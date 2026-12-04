from unittest.mock import patch

from django.test import SimpleTestCase

from apps.lugares.clients import RuteoNoDisponible

URL = "/api/rutas/calcular/"
PARAMS = {
    "lat": "-17.7795",
    "lng": "-63.1935",
    "destino_lat": "-17.7760",
    "destino_lng": "-63.1905",
    "destino_nombre": "Sede Central FUP",
}

RESPUESTA_OSRM = {
    "distance": 500.0,
    "duration": 400.0,
    "geometry": {
        "type": "LineString",
        "coordinates": [[-63.1934, -17.7794], [-63.1906, -17.7761]],
    },
    "legs": [
        {
            "steps": [
                {
                    "name": "Avenida 26 de Febrero",
                    "distance": 120.4,
                    "maneuver": {"type": "depart", "location": [-63.1934, -17.7794]},
                },
                {
                    "name": "",
                    "distance": 300.0,
                    "maneuver": {
                        "type": "turn",
                        "modifier": "left",
                        "location": [-63.1920, -17.7780],
                    },
                },
                {
                    "name": "",
                    "distance": 0,
                    "maneuver": {"type": "arrive", "location": [-63.1906, -17.7761]},
                },
            ]
        }
    ],
}


class RutaCalculadaTests(SimpleTestCase):
    @patch("apps.lugares.selectors.ruta_peatonal_osrm", return_value=RESPUESTA_OSRM)
    def test_ruta_por_calles_con_pasos_en_espanol(self, osrm):
        respuesta = self.client.get(URL, PARAMS)

        self.assertEqual(respuesta.status_code, 200)
        datos = respuesta.json()
        self.assertEqual(datos["fuente"], "osrm")
        # OSRM recibe (lng, lat).
        osrm.assert_called_once_with(
            origen=(-63.1935, -17.7795), destino=(-63.1905, -17.776)
        )
        # La línea une los puntos reales con el tramo de calle.
        coords = datos["geometria"]["coordinates"]
        self.assertEqual(coords[0], [-63.1935, -17.7795])
        self.assertEqual(coords[-1], [-63.1905, -17.776])
        self.assertGreater(datos["distancia_m"], 0)
        instrucciones = [paso["instruccion"] for paso in datos["pasos"]]
        self.assertEqual(
            instrucciones,
            [
                "Sal por Avenida 26 de Febrero y avanza 120 m.",
                "Gira a la izquierda y avanza 300 m.",
                "Llegaste a Sede Central FUP.",
            ],
        )

    @patch(
        "apps.lugares.selectors.ruta_peatonal_osrm",
        side_effect=RuteoNoDisponible("sin red"),
    )
    def test_sin_servicio_devuelve_linea_recta(self, _osrm):
        datos = self.client.get(URL, PARAMS).json()

        self.assertEqual(datos["fuente"], "linea_recta")
        self.assertEqual(len(datos["geometria"]["coordinates"]), 2)
        self.assertEqual(datos["pasos"][-1]["instruccion"], "Llegaste a Sede Central FUP.")

    def test_faltan_coordenadas_del_destino(self):
        respuesta = self.client.get(URL, {"lat": "-17.7", "lng": "-63.1"})

        self.assertEqual(respuesta.status_code, 400)

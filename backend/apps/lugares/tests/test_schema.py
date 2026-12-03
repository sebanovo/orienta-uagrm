from django.contrib.gis.geos import LineString, Point, Polygon
from django.db import connection
from django.test import TestCase

from apps.lugares.management.commands.seed_sig import _categoria_y_capa
from apps.lugares.models import (
    Capa,
    CategoriaLugar,
    ElementoMapa,
    Estilo,
    Posicion,
    Ruta,
    ZonaMonitoreo,
)
from apps.lugares.selectors import mapa_payload


class EsquemaEspacialTests(TestCase):
    def setUp(self):
        self.estilo = Estilo.objects.create(
            nombre="Estilo test",
            color="#2563eb",
            color_relleno="#93c5fd",
            opacidad=0.25,
        )
        self.capa = Capa.objects.create(
            codigo="3",
            nombre="Facultades y Carreras",
            slug="facultades",
            tipo_geometria="poligono",
            estilo=self.estilo,
            color="#2563eb",
        )
        self.poligono = Polygon(
            (
                (-63.1920, -17.7780),
                (-63.1910, -17.7780),
                (-63.1910, -17.7770),
                (-63.1920, -17.7770),
                (-63.1920, -17.7780),
            ),
            srid=4326,
        )
        self.elemento = ElementoMapa.objects.create(
            nombre="Edificio de prueba",
            categoria=CategoriaLugar.MODULO,
            capa=self.capa,
            estilo=self.estilo,
            geom=self.poligono,
            codigo_externo="test/1",
        )
        self.posicion = Posicion.objects.create(
            nombre="FUP prueba",
            codigo="FUP-TEST",
            categoria=CategoriaLugar.GREMIAL,
            geom=Point(-63.1925445, -17.7743915, srid=4326),
            capa=self.capa,
        )
        self.zona = ZonaMonitoreo.objects.create(
            nombre="Zona test",
            codigo="ZONA-TEST",
            tipo="campus",
            color="#0ea5e9",
            geom=self.poligono,
        )

    def test_todas_las_geometrias_son_4326(self):
        self.assertEqual(self.elemento.geom.srid, 4326)
        self.assertEqual(self.posicion.geom.srid, 4326)
        self.assertEqual(self.zona.geom.srid, 4326)

    def test_indices_gist_en_columnas_geom(self):
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT tablename, indexdef
                FROM pg_indexes
                WHERE tablename IN
                    ('zona_monitoreo', 'posicion', 'elemento_mapa', 'posicion_usuario')
                  AND indexdef ILIKE '%USING gist%'
                """
            )
            filas = cursor.fetchall()
        tablas = {fila[0] for fila in filas}
        self.assertIn("zona_monitoreo", tablas)
        self.assertIn("posicion", tablas)
        self.assertIn("elemento_mapa", tablas)
        self.assertIn("posicion_usuario", tablas)

    def test_area_metros_cuadrados(self):
        # ~111 m x ~105 m en la latitud de Santa Cruz.
        self.assertGreater(self.elemento.area_m2, 11_000)
        self.assertLess(self.elemento.area_m2, 12_500)

    def test_total_de_capa_suma_elementos_y_posiciones(self):
        self.assertEqual(mapa_payload()["capas"][0]["total"], 2)

    def test_la_ful_no_pertenece_a_la_capa_de_docentes(self):
        props = {"@id": "way/310183821", "name": "Federación Universitaria Local"}
        self.assertEqual(_categoria_y_capa(props), (CategoriaLugar.OTRO, "16"))
        props = {"@id": "x", "name": "Federación Universitaria de Profesores"}
        self.assertEqual(_categoria_y_capa(props), (CategoriaLugar.GREMIAL, "7"))

    def test_mapa_payload_incluye_capas_y_geojson(self):
        payload = mapa_payload()
        self.assertEqual(payload["capas"][0]["codigo"], "3")
        self.assertEqual(payload["elementos"]["type"], "FeatureCollection")
        self.assertEqual(payload["posiciones"]["type"], "FeatureCollection")
        self.assertEqual(payload["zonas"]["type"], "FeatureCollection")
        self.assertEqual(
            payload["elementos"]["features"][0]["properties"]["nombre"],
            "Edificio de prueba",
        )

    def test_endpoint_mapa(self):
        response = self.client.get("/api/mapa/")
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertIn("elementos", payload)
        self.assertIn("recursos", payload)
        self.assertTrue(
            payload["recursos"]["campus_aerial"].startswith("/static/lugares/")
        )

    def test_endpoint_recursos(self):
        response = self.client.get("/api/recursos/")
        self.assertEqual(response.status_code, 200)
        recursos = response.json()
        self.assertEqual(
            recursos["modelo_fup"],
            "/static/lugares/modelos/edificio_fup_web.glb",
        )
        self.assertIn("planta_baja", recursos["planos"])

    def test_consulta_espacial_cercanos(self):
        response = self.client.get(
            "/api/cercanos/",
            {"lat": -17.7775, "lng": -63.1915, "radio": 500},
        )
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertGreaterEqual(payload["total"], 1)
        self.assertEqual(payload["elementos"]["type"], "FeatureCollection")
        self.assertGreaterEqual(
            payload["elementos"]["features"][0]["properties"]["distancia_m"], 0
        )

    def test_consulta_espacial_zonas(self):
        response = self.client.get(
            "/api/zonas/contiene/", {"lat": -17.7775, "lng": -63.1915}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total"], 1)
        self.assertEqual(
            response.json()["zonas"][0]["properties"]["codigo"], "ZONA-TEST"
        )

    def test_distancia_calculada_de_ruta(self):
        Ruta.objects.create(
            nombre="Ruta de prueba",
            slug="ruta-prueba",
            geom=LineString(
                (
                    (-63.1920, -17.7780),
                    (-63.1910, -17.7770),
                ),
                srid=4326,
            ),
            distancia_m=0,
        )
        response = self.client.get("/api/rutas/ruta-prueba/distancia/")
        self.assertEqual(response.status_code, 200)
        self.assertGreater(response.json()["distancia_calculada_m"], 100)


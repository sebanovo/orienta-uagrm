from django.db import migrations

MAPEO = {
    "/assets/campus-aerial.jpg": "lugares/img/campus-aerial.jpg",
    "/assets/pasillo-fup.jpg": "lugares/img/pasillo-fup.jpg",
    "/assets/fup-fachada.jpg": "lugares/img/fup-fachada.jpg",
    "/modelos/edificio_fup_web.glb": "lugares/modelos/edificio_fup_web.glb",
    "/planos/planta-baja.pdf": "lugares/planos/planta-baja.pdf",
    "/planos/primer-piso.pdf": "lugares/planos/primer-piso.pdf",
    "/planos/segundo-piso.pdf": "lugares/planos/segundo-piso.pdf",
}


def _migrar(apps, mapping):
    Recorrido = apps.get_model("lugares", "Recorrido360")
    Modelo = apps.get_model("lugares", "Modelo3D")
    Posicion = apps.get_model("lugares", "Posicion")

    for viejo, nuevo in mapping.items():
        Recorrido.objects.filter(imagen=viejo).update(imagen=nuevo)
        Modelo.objects.filter(archivo=viejo).update(archivo=nuevo)
        Modelo.objects.filter(plano_pb=viejo).update(plano_pb=nuevo)
        Modelo.objects.filter(plano_p1=viejo).update(plano_p1=nuevo)
        Modelo.objects.filter(plano_p2=viejo).update(plano_p2=nuevo)
        Posicion.objects.filter(imagen=viejo).update(imagen=nuevo)


def forwards(apps, schema_editor):
    _migrar(apps, MAPEO)


def backwards(apps, schema_editor):
    _migrar(apps, {nuevo: viejo for viejo, nuevo in MAPEO.items()})


class Migration(migrations.Migration):
    dependencies = [
        ("lugares", "0003_posicion_foto"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]

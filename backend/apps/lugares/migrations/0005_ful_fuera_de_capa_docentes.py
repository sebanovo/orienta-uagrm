"""Saca la FUL (federación de estudiantes) de la capa 7, que es de docentes.

En bases nuevas el registro aún no existe y lo crea bien `seed_sig`.
"""

from django.db import migrations

FUL = "way/310183821"


def _mover(apps, *, desde: str, hacia: str, categoria: str) -> None:
    Capa = apps.get_model("lugares", "Capa")
    ElementoMapa = apps.get_model("lugares", "ElementoMapa")
    capa = Capa.objects.filter(codigo=hacia).first()
    if capa is None:
        return
    ElementoMapa.objects.filter(codigo_externo=FUL, capa__codigo=desde).update(
        capa=capa, estilo=capa.estilo, categoria=categoria
    )


def aplicar(apps, schema_editor):
    _mover(apps, desde="7", hacia="16", categoria="otro")


def revertir(apps, schema_editor):
    _mover(apps, desde="16", hacia="7", categoria="gremial")


class Migration(migrations.Migration):
    dependencies = [("lugares", "0004_migrar_assets_a_static")]

    operations = [migrations.RunPython(aplicar, revertir)]

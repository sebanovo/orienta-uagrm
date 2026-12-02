import django.contrib.gis.db.models.fields
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Lugar",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("nombre", models.CharField(max_length=150, verbose_name="nombre")),
                (
                    "capa",
                    models.CharField(
                        db_index=True,
                        help_text="Capa temática o número de capa asignado (1-22).",
                        max_length=80,
                        verbose_name="capa",
                    ),
                ),
                (
                    "grupo",
                    models.CharField(
                        db_index=True,
                        default="G18",
                        help_text="Grupo responsable de la capa (p. ej. G18).",
                        max_length=10,
                        verbose_name="grupo",
                    ),
                ),
                ("descripcion", models.TextField(blank=True, verbose_name="descripción")),
                (
                    "geom",
                    django.contrib.gis.db.models.fields.GeometryField(
                        srid=4326, verbose_name="geometría"
                    ),
                ),
                ("activo", models.BooleanField(default=True, verbose_name="activo")),
                (
                    "creado_en",
                    models.DateTimeField(auto_now_add=True, verbose_name="creado en"),
                ),
                (
                    "actualizado_en",
                    models.DateTimeField(auto_now=True, verbose_name="actualizado en"),
                ),
            ],
            options={
                "verbose_name": "lugar",
                "verbose_name_plural": "lugares",
                "ordering": ["nombre"],
            },
        ),
    ]

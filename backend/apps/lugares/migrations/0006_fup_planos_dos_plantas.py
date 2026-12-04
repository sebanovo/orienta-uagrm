from django.db import migrations

SEGUNDO_PISO = "lugares/planos/segundo-piso.pdf"


def forwards(apps, schema_editor):
    """Los planos nuevos del FUP solo tienen planta baja y primer piso."""
    Modelo = apps.get_model("lugares", "Modelo3D")
    Modelo.objects.filter(plano_p2=SEGUNDO_PISO).update(plano_p2="")


class Migration(migrations.Migration):
    dependencies = [
        ("lugares", "0005_ful_fuera_de_capa_docentes"),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]

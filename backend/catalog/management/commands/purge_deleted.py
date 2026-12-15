"""Purga definitiva de los registros eliminados por borrado lógico.

Elimina de la base los registros que llevan eliminados más tiempo que el
periodo de retención configurado (`SOFT_DELETE_RETENTION_DAYS`, 30 días por
defecto). Pensado para ejecutarse de forma periódica (p. ej. tarea programada).

    python manage.py purge_deleted
    python manage.py purge_deleted --days 7
"""

from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import ProtectedError
from django.utils import timezone

from catalog.models import Category, Product


class Command(BaseCommand):
    help = "Borra definitivamente los registros eliminados fuera del periodo de retención."

    def add_arguments(self, parser):
        parser.add_argument(
            "--days",
            type=int,
            default=None,
            help="Días de retención a considerar (por defecto, la configuración).",
        )

    def handle(self, *args, **options):
        days = options["days"]
        if days is None:
            days = getattr(settings, "SOFT_DELETE_RETENTION_DAYS", 30)
        cutoff = timezone.now() - timedelta(days=days)

        deleted_products = Product.all_objects.filter(
            is_deleted=True, deleted_at__lte=cutoff
        )
        deleted_categories = Category.all_objects.filter(
            is_deleted=True, deleted_at__lte=cutoff
        )

        product_count = deleted_products.count()
        # Borra primero los productos (sus variantes caen por CASCADE).
        deleted_products.hard_delete()

        category_count = 0
        blocked = 0
        for category in deleted_categories:
            # No se purga una categoría que aún tenga productos (vivos o no).
            if Product.all_objects.filter(category=category).exists():
                blocked += 1
                continue
            try:
                category.delete()
                category_count += 1
            except ProtectedError:
                blocked += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Purga completada: {product_count} producto(s) y "
                f"{category_count} categoría(s) eliminados definitivamente "
                f"(retención: {days} días)."
            )
        )
        if blocked:
            self.stdout.write(
                self.style.WARNING(
                    f"{blocked} categoría(s) no se purgaron por tener productos asociados."
                )
            )

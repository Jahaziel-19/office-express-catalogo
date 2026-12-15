"""Modelos del catálogo: categorías, productos y variantes.

Se usa borrado lógico (soft delete): al eliminar desde el panel los registros no
se borran de la base; quedan ocultos para el panel y siguen visibles únicamente
para el personal (staff) en el admin de Django durante el periodo de retención
configurado (`SOFT_DELETE_RETENTION_DAYS`). Un comando de purga los elimina
definitivamente al vencer dicho periodo.
"""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class SoftDeleteQuerySet(models.QuerySet):
    """Consultas compartidas por los modelos con borrado lógico."""

    def alive(self):
        """Solo registros vigentes (no eliminados)."""
        return self.filter(is_deleted=False)

    def deleted(self):
        """Solo registros eliminados, pendientes de purga."""
        return self.filter(is_deleted=True)

    def soft_delete(self):
        """Marca los registros como eliminados sin borrarlos de la base."""
        return self.update(is_deleted=True, deleted_at=timezone.now())

    def hard_delete(self):
        """Borra físicamente los registros (purga programada)."""
        return super().delete()


class _AliveManagerMixin:
    """Restringe el queryset del manager a los registros vigentes."""

    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False)


class CategoryQuerySet(SoftDeleteQuerySet):
    """Consultas de categorías."""


class CategoryManager(_AliveManagerMixin, models.Manager.from_queryset(CategoryQuerySet)):
    """Manager por defecto: solo categorías vigentes."""


class Category(models.Model):
    """Agrupación de productos del catálogo."""

    name = models.CharField("nombre", max_length=80, unique=True)
    description = models.TextField("descripción", blank=True)
    is_deleted = models.BooleanField("eliminada", default=False)
    deleted_at = models.DateTimeField("eliminada el", null=True, blank=True)
    created_at = models.DateTimeField("creada el", auto_now_add=True)
    updated_at = models.DateTimeField("actualizada el", auto_now=True)

    objects = CategoryManager()
    all_objects = CategoryQuerySet.as_manager()

    class Meta:
        ordering = ["name"]
        verbose_name = "categoría"
        verbose_name_plural = "categorías"
        base_manager_name = "all_objects"

    def __str__(self) -> str:
        return self.name


class ProductQuerySet(SoftDeleteQuerySet):
    """Consultas de productos."""

    def visible(self):
        """Productos que pueden mostrarse en el catálogo público.

        Requiere estar publicado, no eliminado, con categoría vigente y al
        menos una presentación activa.
        """
        return self.filter(
            is_deleted=False,
            is_published=True,
            category__is_deleted=False,
            variants__is_active=True,
        ).distinct()


class ProductManager(_AliveManagerMixin, models.Manager.from_queryset(ProductQuerySet)):
    """Manager por defecto: solo productos vigentes."""


class Product(models.Model):
    """Producto del catálogo.

    Requiere imagen principal y, para publicarse, al menos una variante activa.
    """

    name = models.CharField("nombre", max_length=120)
    description = models.TextField("descripción", blank=True)
    image = models.ImageField("imagen principal", upload_to="products/")
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products",
        verbose_name="categoría",
    )
    is_published = models.BooleanField("publicado", default=False)
    is_deleted = models.BooleanField("eliminado", default=False)
    deleted_at = models.DateTimeField("eliminado el", null=True, blank=True)
    created_at = models.DateTimeField("creado el", auto_now_add=True)
    updated_at = models.DateTimeField("actualizado el", auto_now=True)

    objects = ProductManager()
    all_objects = ProductQuerySet.as_manager()

    class Meta:
        ordering = ["name"]
        verbose_name = "producto"
        verbose_name_plural = "productos"
        base_manager_name = "all_objects"

    def __str__(self) -> str:
        return self.name


class ProductVariant(models.Model):
    """Presentación concreta de un producto, con su propio código y precio."""

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="variants",
        verbose_name="producto",
    )
    code = models.CharField("código", max_length=40, unique=True)
    name = models.CharField("presentación", max_length=120)
    price = models.DecimalField(
        "precio",
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    image = models.ImageField("imagen", upload_to="variants/", blank=True, null=True)
    is_active = models.BooleanField("activa", default=True)
    created_at = models.DateTimeField("creada el", auto_now_add=True)
    updated_at = models.DateTimeField("actualizada el", auto_now=True)

    class Meta:
        ordering = ["price", "name"]
        verbose_name = "variante"
        verbose_name_plural = "variantes"

    def __str__(self) -> str:
        return f"{self.product.name} · {self.name}"

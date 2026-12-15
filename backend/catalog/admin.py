"""Registro en el admin de Django.

El panel propio oculta los registros eliminados; aquí, en el admin para
usuarios staff, siguen visibles durante el periodo de retención
(`SOFT_DELETE_RETENTION_DAYS`) y pueden restaurarse o purgarse manualmente.
"""

from django.contrib import admin

from .models import Category, Product, ProductVariant


@admin.action(description="Restaurar seleccionados")
def restaurar(modeladmin, request, queryset):
    """Devuelve los registros eliminados al panel y al catálogo público."""
    queryset.update(is_deleted=False, deleted_at=None)


@admin.action(description="Eliminar definitivamente (purgar)")
def purgar(modeladmin, request, queryset):
    """Borra los registros de forma irreversible."""
    queryset.hard_delete()


class SoftDeleteAdmin(admin.ModelAdmin):
    """Admin que muestra también los registros eliminados (visible para staff)."""

    actions = [restaurar, purgar]

    def get_queryset(self, request):
        return self.model.all_objects.all()


@admin.register(Category)
class CategoryAdmin(SoftDeleteAdmin):
    list_display = ("name", "is_deleted", "deleted_at", "products_count", "created_at")
    list_filter = ("is_deleted",)
    search_fields = ("name", "description")

    @admin.display(description="productos")
    def products_count(self, obj):
        return Product.all_objects.filter(category=obj).count()


class ProductVariantInline(admin.TabularInline):
    """Las variantes se gestionan desde el formulario del producto."""

    model = ProductVariant
    extra = 1
    fields = ("code", "name", "price", "image", "is_active")


@admin.register(Product)
class ProductAdmin(SoftDeleteAdmin):
    list_display = (
        "name",
        "category",
        "is_deleted",
        "is_published",
        "deleted_at",
        "created_at",
    )
    list_filter = ("is_deleted", "is_published", "category")
    search_fields = ("name", "description", "variants__code")
    list_select_related = ("category",)
    inlines = [ProductVariantInline]


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "product", "price", "is_active")
    list_filter = ("is_active",)
    search_fields = ("code", "name", "product__name")

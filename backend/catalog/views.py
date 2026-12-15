"""Vistas del catálogo: endpoints administrativos y públicos.

Las eliminaciones del panel son *borrado lógico*: el registro se oculta del
panel y del catálogo público, pero permanece en la base visible para el staff
en el admin de Django durante el periodo de retención. No se permite eliminar:

* categorías con productos vigentes;
* productos con presentaciones (variantes).
"""

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, Product, ProductVariant
from .serializers import (
    CategorySerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ProductWriteSerializer,
    PublicCategorySerializer,
    PublicProductDetailSerializer,
    PublicProductListSerializer,
    VariantSerializer,
)

FILTERABLE_BOOLS = ("is_published",)
PRODUCT_ORDERINGS = {
    "name",
    "-name",
    "created_at",
    "-created_at",
    "category__name",
    "-category__name",
}


def soft_delete(instance):
    """Marca un registro como eliminado sin borrarlo de la base."""
    instance.is_deleted = True
    instance.deleted_at = timezone.now()
    instance.save(update_fields=["is_deleted", "deleted_at"])


def parse_ids(raw):
    """Normaliza una lista de identificadores recibida del cliente."""
    if not isinstance(raw, list):
        return []
    ids = []
    for value in raw:
        try:
            ids.append(int(value))
        except (TypeError, ValueError):
            continue
    return ids


# ===== Categorías (administración) =====


class CategoryListCreateView(generics.ListCreateAPIView):
    """GET /api/categories/ · POST /api/categories/ (administración)."""

    serializer_class = CategorySerializer

    def paginate_queryset(self, queryset):
        # `?all=true` devuelve la lista completa (para selectores del panel).
        if self.request.query_params.get("all") in {"true", "1"}:
            return None
        return super().paginate_queryset(queryset)

    def get_queryset(self):
        queryset = Category.objects.all()
        params = self.request.query_params

        search = params.get("search")
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(description__icontains=search)
            )

        return queryset.order_by("name")


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/categories/{id}/ (administración)."""

    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        products = Product.objects.filter(category=category).count()
        if products:
            plural = "productos" if products != 1 else "producto"
            return Response(
                {
                    "detail": (
                        f"No se puede eliminar «{category.name}» porque tiene "
                        f"{products} {plural} asociado(s). Reasígnalos o elimínalos primero."
                    ),
                    "conflicts": {"products": products},
                },
                status=status.HTTP_409_CONFLICT,
            )
        soft_delete(category)
        return Response(status=status.HTTP_204_NO_CONTENT)


class CategoryBulkDeleteView(APIView):
    """POST /api/categories/bulk-delete/ · elimina varias categorías sin conflicto."""

    def post(self, request):
        ids = parse_ids(request.data.get("ids"))
        if not ids:
            return Response(
                {"detail": "Selecciona al menos una categoría."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted: list[int] = []
        blocked: list[dict] = []
        for category in Category.objects.filter(id__in=ids):
            products = Product.objects.filter(category=category).count()
            if products:
                plural = "productos" if products != 1 else "producto"
                blocked.append(
                    {
                        "id": category.id,
                        "name": category.name,
                        "count": products,
                        "reason": f"Tiene {products} {plural} asociado(s).",
                    }
                )
            else:
                soft_delete(category)
                deleted.append(category.id)

        return Response({"deleted": deleted, "blocked": blocked})


# ===== Productos (administración) =====


class ProductQuerysetMixin:
    """Queryset base del administrador con relaciones precargadas."""

    def base_queryset(self):
        return Product.objects.select_related("category").prefetch_related("variants")


class ProductListCreateView(ProductQuerysetMixin, generics.ListCreateAPIView):
    """GET /api/products/ · POST /api/products/ (administración)."""

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ProductWriteSerializer
        return ProductListSerializer

    def get_queryset(self):
        queryset = self.base_queryset()
        params = self.request.query_params

        search = params.get("search")
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(variants__code__icontains=search)
            ).distinct()
        category = params.get("category")
        if category:
            queryset = queryset.filter(category_id=category)
        for field in FILTERABLE_BOOLS:
            value = params.get(field)
            if value in {"true", "false"}:
                queryset = queryset.filter(**{field: value == "true"})

        ordering = params.get("ordering") or "name"
        if ordering in PRODUCT_ORDERINGS:
            queryset = queryset.order_by(ordering)

        return queryset

    def create(self, request, *args, **kwargs):
        write_serializer = self.get_serializer(data=request.data)
        write_serializer.is_valid(raise_exception=True)
        product = write_serializer.save()
        detail = ProductDetailSerializer(product, context=self.get_serializer_context())
        return Response(detail.data, status=status.HTTP_201_CREATED)


class ProductDetailView(ProductQuerysetMixin, generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/products/{id}/ (administración)."""

    def get_queryset(self):
        return self.base_queryset()

    def get_serializer_class(self):
        if self.request.method in {"PUT", "PATCH"}:
            return ProductWriteSerializer
        return ProductDetailSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        write_serializer = self.get_serializer(instance, data=request.data, partial=partial)
        write_serializer.is_valid(raise_exception=True)
        product = write_serializer.save()
        detail = ProductDetailSerializer(product, context=self.get_serializer_context())
        return Response(detail.data)

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        variants = product.variants.count()
        if variants:
            plural = "presentaciones" if variants != 1 else "presentación"
            return Response(
                {
                    "detail": (
                        f"No se puede eliminar «{product.name}» porque tiene "
                        f"{variants} {plural}. Elimínalas primero."
                    ),
                    "conflicts": {"variants": variants},
                },
                status=status.HTTP_409_CONFLICT,
            )
        soft_delete(product)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductBulkDeleteView(APIView):
    """POST /api/products/bulk-delete/ · elimina varios productos sin conflicto."""

    def post(self, request):
        ids = parse_ids(request.data.get("ids"))
        if not ids:
            return Response(
                {"detail": "Selecciona al menos un producto."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted: list[int] = []
        blocked: list[dict] = []
        for product in Product.objects.filter(id__in=ids):
            variants = product.variants.count()
            if variants:
                plural = "presentaciones" if variants != 1 else "presentación"
                blocked.append(
                    {
                        "id": product.id,
                        "name": product.name,
                        "count": variants,
                        "reason": f"Tiene {variants} {plural}.",
                    }
                )
            else:
                soft_delete(product)
                deleted.append(product.id)

        return Response({"deleted": deleted, "blocked": blocked})


class ProductVariantListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/products/{id}/variants/ (administración)."""

    serializer_class = VariantSerializer
    pagination_class = None

    def get_product(self):
        return get_object_or_404(Product, pk=self.kwargs["product_id"])

    def get_queryset(self):
        return (
            ProductVariant.objects.select_related("product")
            .filter(product_id=self.kwargs["product_id"])
            .order_by("price", "name")
        )

    def perform_create(self, serializer):
        serializer.save(product=self.get_product())


class VariantDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/variants/{id}/ (administración).

    Al eliminar una presentación se borra de forma definitiva; así un producto
    puede quedarse sin variantes y, entonces sí, eliminarse.
    """

    queryset = ProductVariant.objects.select_related("product")
    serializer_class = VariantSerializer

    def destroy(self, request, *args, **kwargs):
        variant = self.get_object()
        variant.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ===== Catálogo público =====


class PublicCategoryListView(generics.ListAPIView):
    """GET /api/public/categories/ · solo categorías vigentes."""

    permission_classes = [AllowAny]
    serializer_class = PublicCategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.order_by("name")


class PublicProductListView(generics.ListAPIView):
    """GET /api/public/products/ · solo productos visibles."""

    permission_classes = [AllowAny]
    serializer_class = PublicProductListSerializer

    def get_queryset(self):
        queryset = (
            Product.objects.visible()
            .select_related("category")
            .prefetch_related("variants")
        )
        params = self.request.query_params

        category = params.get("category")
        if category:
            queryset = queryset.filter(category_id=category)
        search = params.get("search")
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(variants__code__icontains=search)
            ).distinct()

        return queryset.order_by("name")


class PublicProductDetailView(generics.RetrieveAPIView):
    """GET /api/public/products/{id}/ · detalle con variantes activas."""

    permission_classes = [AllowAny]
    serializer_class = PublicProductDetailSerializer

    def get_queryset(self):
        return (
            Product.objects.visible()
            .select_related("category")
            .prefetch_related("variants")
        )

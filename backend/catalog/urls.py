"""Rutas de la API del catálogo."""

from django.urls import path

from .views import (
    CategoryBulkDeleteView,
    CategoryDetailView,
    CategoryListCreateView,
    ProductBulkDeleteView,
    ProductDetailView,
    ProductListCreateView,
    ProductVariantListCreateView,
    PublicCategoryListView,
    PublicProductDetailView,
    PublicProductListView,
    VariantDetailView,
)

urlpatterns = [
    # --- Administración (requieren autenticación) ---
    path("categories/", CategoryListCreateView.as_view(), name="category-list"),
    path("categories/bulk-delete/", CategoryBulkDeleteView.as_view(), name="category-bulk-delete"),
    path("categories/<int:pk>/", CategoryDetailView.as_view(), name="category-detail"),
    path("products/", ProductListCreateView.as_view(), name="product-list"),
    path("products/bulk-delete/", ProductBulkDeleteView.as_view(), name="product-bulk-delete"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="product-detail"),
    path(
        "products/<int:product_id>/variants/",
        ProductVariantListCreateView.as_view(),
        name="variant-list",
    ),
    path("variants/<int:pk>/", VariantDetailView.as_view(), name="variant-detail"),
    # --- Catálogo público (sin autenticación) ---
    path("public/categories/", PublicCategoryListView.as_view(), name="public-categories"),
    path("public/products/", PublicProductListView.as_view(), name="public-products"),
    path(
        "public/products/<int:pk>/",
        PublicProductDetailView.as_view(),
        name="public-product-detail",
    ),
]

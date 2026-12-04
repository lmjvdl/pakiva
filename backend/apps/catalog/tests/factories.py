import itertools

import factory

from apps.brands.models import Brand
from apps.catalog.models import AttributeDefinition, Category, Product
from apps.catalog.services.category import refresh_category_path
from apps.owners.models import Owner

_seq = itertools.count(1)


class BrandFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Brand

    name = factory.Sequence(lambda n: f"برند {n}")
    slug = factory.Sequence(lambda n: f"brand-{n}")


class OwnerFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Owner

    name = factory.Sequence(lambda n: f"مالک {n}")


class CategoryFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Category

    name = factory.Sequence(lambda n: f"دسته {n}")
    slug = factory.Sequence(lambda n: f"cat-{n}")

    @classmethod
    def _create(cls, model_class, *args, **kwargs):
        category = super()._create(model_class, *args, **kwargs)
        return refresh_category_path(category)


class AttributeFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = AttributeDefinition

    name = factory.Sequence(lambda n: f"ویژگی {n}")
    slug = factory.Sequence(lambda n: f"attr-{n}")


class ProductFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Product

    title = factory.Sequence(lambda n: f"محصول {n}")
    slug = factory.Sequence(lambda n: f"product-{n}")
    sku = factory.Sequence(lambda n: f"SKU{n}")
    brand = factory.SubFactory(BrandFactory)
    owner = factory.SubFactory(OwnerFactory)
    category = factory.SubFactory(CategoryFactory)
    price = 100_000
    cost_price = 60_000
    length_cm, width_cm, height_cm = 30, 20, 10
    stock = 10

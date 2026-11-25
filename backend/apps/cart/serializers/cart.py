from rest_framework import serializers


class CartItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=0, max_value=100, default=1)


class CartQuantitySerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0, max_value=100)


class CartPairsSerializer(serializers.Serializer):
    items = CartItemInputSerializer(many=True, max_length=100)

    def to_pairs(self) -> list[tuple[int, int]]:
        return [(i["product_id"], i["quantity"]) for i in self.validated_data["items"]]

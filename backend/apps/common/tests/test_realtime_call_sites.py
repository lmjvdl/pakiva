"""Every service that should wake the admin notification feed actually does, for a plain customer action."""
import pytest

from apps.accounts.models import User
from apps.articles.models import Article, ArticleStatus
from apps.catalog.tests.factories import ProductFactory
from apps.comments.services.comments import add_comment
from apps.feedback.services.feedback import submit_feedback
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.orders.services.status import mark_order_paid
from apps.qa.services.questions import ask_question
from apps.reviews.services.reviews import create_review
from apps.tickets.models import Department
from apps.tickets.services.tickets import create_ticket, customer_reply


@pytest.fixture
def _spy(monkeypatch):
    calls: list[tuple[str, str]] = []

    def record(key: str, message: str) -> None:
        calls.append((key, message))

    for module in (
        "apps.orders.services.status",
        "apps.tickets.services.tickets",
        "apps.reviews.services.reviews",
        "apps.qa.services.questions",
        "apps.comments.services.comments",
        "apps.feedback.services.feedback",
    ):
        monkeypatch.setattr(f"{module}.publish_event", record)
    return calls


@pytest.mark.django_db
def test_order_paid_wakes_the_sales_counter(_spy) -> None:
    product = ProductFactory()
    customer = User.objects.create(username="09150000000", mobile="09150000000")
    order = Order.objects.create(
        number="N1", user=customer, status=OrderStatus.PENDING_PAYMENT, receiver_name="r",
        receiver_mobile="09120000000", province="p", city="c", postal_code="1234567890",
        address_line="a", items_total=1, total=1,
    )
    OrderItem.objects.create(order=order, product=product, title=product.title, sku=product.sku, brand_name="b", quantity=1, original_price=1, unit_price=1)
    mark_order_paid(order.pk)
    assert _spy and _spy[0][0] == "orders_to_process"


@pytest.mark.django_db
def test_new_ticket_and_customer_reply_wake_support(_spy) -> None:
    department = Department.objects.create(name="پشتیبانی", slug="support", response_sla_hours=24)
    customer = User.objects.create(username="09150000001", mobile="09150000001")
    ticket = create_ticket(customer, department=department, subject="مشکل", priority="normal", body="سلام", order=None, files=[])
    assert _spy[-1][0] == "open_tickets"
    customer_reply(ticket, customer, "ادامه پیام", [])
    assert _spy[-1][0] == "open_tickets"


@pytest.mark.django_db
def test_pending_review_wakes_the_moderation_counter(_spy) -> None:
    product = ProductFactory()
    customer = User.objects.create(username="09150000002", mobile="09150000002")
    create_review(customer, product, {"rating": 5, "body": "خوب بود", "cons": "بسته‌بندی ضعیف"})
    assert _spy[-1][0] == "pending_reviews"


@pytest.mark.django_db
def test_pending_question_wakes_the_moderation_counter(_spy) -> None:
    product = ProductFactory()
    customer = User.objects.create(username="09150000003", mobile="09150000003")
    ask_question(customer, product, "این محصول گارانتی دارد؟")
    assert _spy[-1][0] == "pending_questions"


@pytest.mark.django_db
def test_pending_comment_wakes_the_moderation_counter(_spy) -> None:
    article = Article.objects.create(title="راهنما", slug="guide-1", source="x", status=ArticleStatus.PUBLISHED)
    customer = User.objects.create(username="09150000004", mobile="09150000004")
    add_comment(customer, article, "مقاله مفیدی بود")
    assert _spy[-1][0] == "pending_comments"


@pytest.mark.django_db
def test_feedback_submission_wakes_its_counter(_spy) -> None:
    submit_feedback(None, {"kind": "suggestion", "mobile": "09150000005", "message": "پیشنهاد می‌کنم رنگ‌بندی بیشتری اضافه کنید"})
    assert _spy[-1][0] == "new_feedback"

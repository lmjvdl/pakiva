from dataclasses import dataclass

from apps.accounting.codenames import ACCOUNTING_MANAGE, ACCOUNTING_VIEW
from apps.accounts.codenames import USER_MANAGE, USER_VIEW
from apps.articles.codenames import ARTICLE_MANAGE, ARTICLE_VIEW
from apps.brands.codenames import BRAND_MANAGE, BRAND_VIEW
from apps.buyerphotos.codenames import BUYER_PHOTO_MODERATE
from apps.catalog.codenames import ATTRIBUTE_MANAGE, CATEGORY_MANAGE, PRODUCT_COST_VIEW, PRODUCT_MANAGE, PRODUCT_VIEW
from apps.comments.codenames import COMMENT_MODERATE
from apps.documents.codenames import DOCUMENTS_PRINT, DOCUMENTS_PROFILE
from apps.feedback.codenames import FEEDBACK_MANAGE
from apps.installments.codenames import INSTALLMENTS_MANAGE, INSTALLMENTS_VIEW
from apps.inventory.codenames import COUNTER_SALE, INVENTORY_MANAGE, INVENTORY_PURCHASE, INVENTORY_VIEW
from apps.marketing.codenames import MARKETING_MANAGE
from apps.orders.codenames import ORDER_MANAGE, ORDER_VIEW
from apps.owners.codenames import OWNER_MANAGE, OWNER_VIEW
from apps.payments.codenames import PAYMENT_VIEW
from apps.permissions.models import Permission
from apps.qa.codenames import QA_MODERATE
from apps.rbac.constants import SELLER_ROLE_SLUG, SHOP_OWNER_ROLE_SLUG
from apps.rbac.models import Role
from apps.reports.codenames import REPORT_PROFIT_VIEW, REPORT_VIEW
from apps.returns.codenames import RETURN_MANAGE, RETURN_VIEW
from apps.reviews.codenames import REVIEW_MODERATE
from apps.surveys.codenames import SURVEY_MANAGE
from apps.tickets.codenames import TICKET_MANAGE, TICKET_REPLY, TICKET_VIEW
from apps.treasury.codenames import TREASURY_MANAGE, TREASURY_VIEW


@dataclass(frozen=True)
class DefaultRole:
    slug: str
    title: str
    codenames: frozenset[str]


COMMUNITY = frozenset({REVIEW_MODERATE, BUYER_PHOTO_MODERATE, QA_MODERATE, COMMENT_MODERATE, SURVEY_MANAGE, FEEDBACK_MANAGE})
SALES_DESK = frozenset({PRODUCT_VIEW, PRODUCT_MANAGE, COUNTER_SALE, ORDER_VIEW, ORDER_MANAGE, RETURN_VIEW, RETURN_MANAGE, TICKET_VIEW, TICKET_REPLY, TICKET_MANAGE})

# The seller never sees purchase prices or profit. The shop owner sees everything except settings (gateways, SMS, shipping,
# return rules, roles), the audit log, errors, marketplaces, site content and support departments.
DEFAULT_ROLES = (
    DefaultRole(SELLER_ROLE_SLUG, "فروشنده", SALES_DESK | COMMUNITY | {ARTICLE_VIEW, ARTICLE_MANAGE}),
    DefaultRole(
        SHOP_OWNER_ROLE_SLUG, "صاحب مغازه",
        SALES_DESK | COMMUNITY | {
            PRODUCT_COST_VIEW, CATEGORY_MANAGE, ATTRIBUTE_MANAGE, BRAND_VIEW, BRAND_MANAGE, OWNER_VIEW, OWNER_MANAGE,
            INVENTORY_VIEW, INVENTORY_MANAGE, INVENTORY_PURCHASE,
            ACCOUNTING_VIEW, ACCOUNTING_MANAGE, TREASURY_VIEW, TREASURY_MANAGE, INSTALLMENTS_VIEW, INSTALLMENTS_MANAGE, DOCUMENTS_PRINT, DOCUMENTS_PROFILE,
            PAYMENT_VIEW, USER_VIEW, USER_MANAGE, REPORT_VIEW, REPORT_PROFIT_VIEW, MARKETING_MANAGE,
        },
    ),
)


def ensure_default_roles() -> None:
    """Create the shop's standard roles when missing; a role edited in the panel keeps its edits."""
    for definition in DEFAULT_ROLES:
        role, created = Role.objects.get_or_create(slug=definition.slug, defaults={"title": definition.title})
        if created:
            role.permissions.set(Permission.objects.filter(codename__in=definition.codenames))

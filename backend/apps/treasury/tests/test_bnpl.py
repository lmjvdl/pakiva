from apps.accounting.models import Account
from apps.treasury.selectors.balances import account_balance
from apps.treasury.services.voucher import BNPL_RECEIVABLE, settle_gateway
from apps.inventory.services.in_store_sale import record_in_store_sale
from apps.inventory.tests.conftest import stocked_product
from apps.treasury.tests.conftest import DAY


def test_bnpl_sale_is_a_receivable_until_the_company_settles(admin, year, bank):
    phone_product = stocked_product(quantity=3, price=10_000_000, cost_price=7_000_000)
    bnpl = Account.objects.get(code=BNPL_RECEIVABLE)
    record_in_store_sale(product_id=phone_product.pk, variant_id=None, quantity=1, unit_price=10_000_000, payment_account=bnpl)
    assert account_balance(bnpl) == 10_000_000
    settle_gateway(bank=bank, gross=10_000_000, fee=300_000, entry_date=DAY, clearing_code=BNPL_RECEIVABLE)
    assert account_balance(bnpl) == 0
    assert account_balance(bank.account) == 9_700_000
    assert account_balance(Account.objects.get(code="6101")) == 300_000


def test_settle_bnpl_through_the_api(admin, year, bank):
    from apps.accounting.services.journal import LineInput, post_entry

    post_entry(entry_date=DAY, description="bnpl sale", lines=[LineInput(Account.objects.get(code=BNPL_RECEIVABLE), debit=5_000), LineInput(Account.objects.get(code="4101"), credit=5_000)])
    response = admin.post("/api/admin/treasury/vouchers/settle-gateway/", {"source": "bnpl", "bank_account": bank.pk, "date": DAY.isoformat(), "amount": 5_000, "fee": 100}, format="json")
    assert response.status_code == 201, response.json()
    assert account_balance(Account.objects.get(code=BNPL_RECEIVABLE)) == 0

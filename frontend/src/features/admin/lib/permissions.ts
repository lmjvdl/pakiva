/** Permission codenames of the backend that decide what the panel shows; the API enforces every one of them again. */
export const PERMISSIONS = {
  costView: "catalog.product.cost",
  productManage: "catalog.product.manage",
  orderView: "orders.order.view",
  counterSale: "inventory.counter.sell",
  ticketView: "tickets.ticket.view",
  inventoryView: "inventory.stock.view",
  reportView: "reports.report.view",
  profitView: "reports.profit.view",
} as const;

/** Whether the signed-in staff member holds a permission; nothing required means open to all staff. */
export type Can = (codename: string | undefined) => boolean;

export interface StaffAccess {
  is_superuser: boolean;
  permissions: string[];
}

export function accessCheck({ is_superuser, permissions }: StaffAccess): Can {
  const held = new Set(permissions);
  return (codename) => codename === undefined || is_superuser || held.has(codename);
}

/** Superusers and anyone holding at least one permission through a role may open the panel. */
export const isStaff = ({ is_superuser, permissions }: StaffAccess): boolean => is_superuser || permissions.length > 0;

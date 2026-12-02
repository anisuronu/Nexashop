import { ActionForm } from "./action-form";
import { fieldClass } from "./form-styles";
import { cancelAdminOrder, cancelCustomerOrder } from "../order-actions";

export function CancellationForm({ orderId, admin = false }: { orderId: string; admin?: boolean }) {
  return (
    <details className="rounded-2xl border border-white/15 p-5">
      <summary className="cursor-pointer font-semibold">Cancel order</summary>
      <div className="mt-5">
        <ActionForm action={admin ? cancelAdminOrder : cancelCustomerOrder} label="Confirm cancellation" secondary>
          <input name="orderId" type="hidden" value={orderId} />
          <label>Cancellation reason
            <textarea required name="reason" minLength={3} maxLength={250} rows={2} className={fieldClass} />
          </label>
        </ActionForm>
      </div>
    </details>
  );
}

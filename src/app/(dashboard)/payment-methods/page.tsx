import { PaymentMethodManager } from "@/components/payment/PaymentMethodManager";

export const metadata = {
    title: "Payment Methods - Repset",
    description: "Manage your payment methods for faster checkout",
};

export default function PaymentMethodsPage() {
    return (
        <div className="container max-w-4xl mx-auto py-8 space-y-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Payment Methods</h1>
                <p className="text-muted-foreground">
                    Manage your saved payment methods for faster and more convenient checkout.
                </p>
            </div>

            <PaymentMethodManager />
        </div>
    );
}
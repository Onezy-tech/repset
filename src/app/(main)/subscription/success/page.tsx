import { PaymentSuccess } from "@/components/payment/PaymentSuccess";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Payment Successful | Repset",
    description: "Your payment has been processed successfully",
};

export default function PaymentSuccessPage() {
    return <PaymentSuccess />;
}
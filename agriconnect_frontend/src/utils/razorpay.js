import { paymentsApi } from '../api/paymentsApi';
import { toast } from 'react-hot-toast';

export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const initiateRazorpayPayment = async ({
  payee_id,
  reference_type, // 'MARKETPLACE_ORDER' | 'EQUIPMENT_BOOKING'
  reference_id,
  amount,
  user,
  onSuccess,
  onDismiss,
}) => {
  const loaded = await loadRazorpayScript();
  if (!loaded) {
    toast.error('Failed to load Razorpay payment gateway. Please check your internet connection.');
    return;
  }

  try {
    toast.loading('Initializing secure Razorpay gateway...', { id: 'rzp-init' });

    // 1. Create order on backend
    const orderRes = await paymentsApi.createPaymentOrder({
      payee_id,
      reference_type,
      reference_id: Number(reference_id),
      amount: Number(amount),
      payment_method: 'UPI',
    });

    toast.dismiss('rzp-init');

    const keyId = orderRes.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID;

    // 2. Configure Razorpay modal
    const options = {
      key: keyId,
      amount: Math.round(Number(orderRes.amount) * 100), // in paise
      currency: orderRes.currency || 'INR',
      name: 'AgriConnect Platform',
      description: `Payment for Reference #${reference_id}`,
      order_id: orderRes.razorpay_order_id,
      prefill: {
        name: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'Farmer',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      theme: {
        color: '#059669', // Emerald brand color
      },
      handler: async function (response) {
        try {
          toast.loading('Verifying payment signature...', { id: 'rzp-verify' });
          await paymentsApi.verifyPaymentSignature({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            payment_id: orderRes.payment_id,
          });
          toast.dismiss('rzp-verify');
          toast.success('🎉 Payment completed & verified successfully!');
          onSuccess?.(response);
        } catch (err) {
          toast.dismiss('rzp-verify');
          toast.error(err?.response?.data?.detail || 'Payment verification failed.');
        }
      },
      modal: {
        ondismiss: function () {
          toast('Payment window closed.', { icon: 'ℹ️' });
          onDismiss?.();
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (resp) {
      toast.error(resp?.error?.description || 'Payment transaction failed.');
    });
    rzp.open();
  } catch (err) {
    toast.dismiss('rzp-init');
    toast.error(err?.response?.data?.detail || 'Failed to initialize Razorpay order.');
  }
};

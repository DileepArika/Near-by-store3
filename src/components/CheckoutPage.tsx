import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CartItem,
  CustomerProfile,
  DeliveryAddress,
  DeliverySlot,
  Order,
  PaymentMethod,
  StorePaymentSettings,
} from '../types';

interface CheckoutPageProps {
  customer: CustomerProfile;
  items: CartItem[];
  storePaymentSettings: StorePaymentSettings | null;
  onBackToStore: () => void;
  onSaveAddress: (address: DeliveryAddress) => Promise<void> | void;
  onPlaceOrder: (payload: {
    address: DeliveryAddress;
    slot: DeliverySlot;
    paymentMethod: PaymentMethod;
    paymentDetailLabel: string;
  }) => Promise<Order | null>;
}

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 25;

type UpiSubMethod = 'id' | 'qr';

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function CheckoutPage({
  customer,
  items,
  storePaymentSettings,
  onBackToStore,
  onSaveAddress,
  onPlaceOrder,
}: CheckoutPageProps) {
  const [fullName, setFullName] = useState(
    customer.savedAddress?.fullName || customer.name
  );
  const [mobile, setMobile] = useState(
    customer.savedAddress?.mobile || customer.mobile
  );
  const [houseNo, setHouseNo] = useState(customer.savedAddress?.houseNo || '');
  const [street, setStreet] = useState(customer.savedAddress?.street || '');
  const [landmark, setLandmark] = useState(customer.savedAddress?.landmark || '');
  const [city, setCity] = useState(customer.savedAddress?.city || '');
  const [pincode, setPincode] = useState(customer.savedAddress?.pincode || '');
  const [addressConfirmed, setAddressConfirmed] = useState(
    Boolean(customer.savedAddress?.houseNo && customer.savedAddress?.pincode)
  );

  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>('morning');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');

  // UPI & Card fields
  const [upiSubMethod, setUpiSubMethod] = useState<UpiSubMethod>('id');
  const [upiId, setUpiId] = useState('');
  const [qrPaymentConfirmed, setQrPaymentConfirmed] = useState(false);
  const [qrReferenceId, setQrReferenceId] = useState('');
  const [copiedUpiId, setCopiedUpiId] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );
  const totalMrp = items.reduce(
    (sum, item) => sum + item.product.mrp * item.quantity,
    0
  );
  const totalSavings = Math.max(0, totalMrp - subtotal);
  const deliveryFee =
    subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : DELIVERY_FEE;
  const grandTotal = subtotal + deliveryFee;

  const validateAddress = (): DeliveryAddress | null => {
    const cleanMobile = mobile.replace(/\D/g, '');
    const cleanPincode = pincode.replace(/\D/g, '');

    if (fullName.trim().length < 2) {
      setValidationError('Step 1: Please enter the recipient full name.');
      return null;
    }
    if (cleanMobile.length !== 10) {
      setValidationError('Step 1: Please enter a valid 10-digit mobile number.');
      return null;
    }
    if (!houseNo.trim()) {
      setValidationError('Step 1: Please enter House / Flat / Building No.');
      return null;
    }
    if (!street.trim()) {
      setValidationError('Step 1: Please enter Street / Area / Locality.');
      return null;
    }
    if (!city.trim()) {
      setValidationError('Step 1: Please enter City.');
      return null;
    }
    if (cleanPincode.length !== 6) {
      setValidationError('Step 1: Please enter a valid 6-digit Pincode.');
      return null;
    }

    return {
      fullName: fullName.trim(),
      mobile: cleanMobile,
      houseNo: houseNo.trim(),
      street: street.trim(),
      landmark: landmark.trim(),
      city: city.trim(),
      pincode: cleanPincode,
    };
  };

  const handleConfirmAddressClick = () => {
    setValidationError(null);
    const validAddress = validateAddress();
    if (!validAddress) return;
    onSaveAddress(validAddress);
    setAddressConfirmed(true);
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (isPlacingOrder) return;
    setValidationError(null);

    if (items.length === 0) {
      setValidationError('Your cart is empty. Please add items before placing an order.');
      return;
    }

    const validAddress = validateAddress();
    if (!validAddress) return;

    let paymentDetailLabel = 'Cash on Delivery (COD)';

    if (paymentMethod === 'upi') {
      if (upiSubMethod === 'id') {
        const cleanUpi = upiId.trim();
        if (!cleanUpi || !/^[\w.-]{2,}@[a-zA-Z0-9]{2,}$/.test(cleanUpi)) {
          setValidationError('Step 3: Please enter a valid UPI ID (e.g. name@okaxis).');
          return;
        }
        paymentDetailLabel = `UPI (${cleanUpi})`.slice(0, 100);
      } else {
        if (!storePaymentSettings?.upiId) {
          setValidationError(
            'Step 3: Store QR payment is not configured by the store admin yet. Please choose Enter UPI ID, COD, or Card.'
          );
          return;
        }
        if (!qrPaymentConfirmed) {
          setValidationError(
            'Step 3: Please scan the QR code and check the payment confirmation box.'
          );
          return;
        }
        const cleanRef = qrReferenceId.trim();
        paymentDetailLabel = cleanRef
          ? `UPI QR (Ref: ${cleanRef})`.slice(0, 100)
          : `UPI QR (${storePaymentSettings.upiId})`.slice(0, 100);
      }
    }

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      const expiryDigits = cardExpiry.replace(/\D/g, '');
      const cvvDigits = cardCvv.replace(/\D/g, '');

      if (digits.length !== 16) {
        setValidationError('Step 3: Please enter a valid 16-digit Card Number.');
        return;
      }
      if (expiryDigits.length !== 4) {
        setValidationError('Step 3: Please enter Card Expiry in MM/YY format.');
        return;
      }
      const month = parseInt(expiryDigits.slice(0, 2), 10);
      if (month < 1 || month > 12) {
        setValidationError('Step 3: Please enter a valid expiry month (01–12).');
        return;
      }
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        setValidationError('Step 3: Please enter a valid 3 or 4-digit CVV.');
        return;
      }
      paymentDetailLabel = `Card ending in ${digits.slice(-4)}`;
    }

    setIsPlacingOrder(true);
    try {
      await onSaveAddress(validAddress);
      await onPlaceOrder({
        address: validAddress,
        slot: deliverySlot,
        paymentMethod,
        paymentDetailLabel,
      });
    } catch {
      // Error surfaced via toast
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      {/* Top Back Bar */}
      <div className="mb-4 sm:mb-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#374151] hover:text-[#111827] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </button>

        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488]">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>Secure Neighborhood Checkout</span>
        </div>
      </div>

      <h1 className="text-xl sm:text-2xl font-bold text-[#111827] mb-5">
        Checkout
      </h1>

      {validationError && (
        <div
          role="alert"
          className="mb-5 px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-sm font-medium text-[#B91C1C]"
        >
          {validationError}
        </div>
      )}

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column: Checkout Steps */}
        <div className="lg:col-span-8 space-y-4 sm:space-y-5">
          {/* Step 1: Confirm Customer & Delivery Details */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-md bg-[#0D9488] text-white text-xs font-bold flex items-center justify-center tabular-nums">
                  1
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Confirm Customer & Delivery Details
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Pre-filled from your account ({customer.email})
                  </p>
                </div>
              </div>
              {addressConfirmed && (
                <button
                  type="button"
                  onClick={() => setAddressConfirmed(false)}
                  className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
                >
                  Edit Address
                </button>
              )}
            </div>

            {addressConfirmed ? (
              <div className="mt-4 p-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                <div className="text-sm text-[#111827]">
                  <p className="font-semibold">
                    {fullName} · <span className="tabular-nums">+91 {mobile}</span>
                  </p>
                  <p className="text-[#4B5563] mt-1">
                    {houseNo}, {street}
                    {landmark ? `, Near ${landmark}` : ''}, {city} -{' '}
                    <span className="font-medium tabular-nums">{pincode}</span>
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Delivery address confirmed
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="chk-fullname"
                    className="block text-xs font-semibold text-[#374151] mb-1.5"
                  >
                    Customer Name *
                  </label>
                  <input
                    id="chk-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="chk-mobile"
                    className="block text-xs font-semibold text-[#374151] mb-1.5"
                  >
                    Mobile Number (+91) *
                  </label>
                  <input
                    id="chk-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) =>
                      setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="10-digit mobile"
                    className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="chk-house"
                    className="block text-xs font-semibold text-[#374151] mb-1.5"
                  >
                    House / Flat No *
                  </label>
                  <input
                    id="chk-house"
                    type="text"
                    value={houseNo}
                    onChange={(e) => setHouseNo(e.target.value)}
                    placeholder="e.g. Flat 302, Green View Apts"
                    className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="chk-street"
                    className="block text-xs font-semibold text-[#374151] mb-1.5"
                  >
                    Street / Area *
                  </label>
                  <input
                    id="chk-street"
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="e.g. 12th Main, Indiranagar"
                    className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="chk-landmark"
                    className="block text-xs font-semibold text-[#374151] mb-1.5"
                  >
                    Landmark (Optional)
                  </label>
                  <input
                    id="chk-landmark"
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Opposite Metro Pillar 42"
                    className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="chk-city"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      City *
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="chk-pincode"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      6-Digit Pincode *
                    </label>
                    <input
                      id="chk-pincode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) =>
                        setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="560038"
                      className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      required
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfirmAddressClick}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0D9488] bg-[#F0FDFA] border border-[#0D9488] rounded-lg hover:bg-[#CCFBF1]/50 transition-colors cursor-pointer"
                  >
                    Save & Confirm Address
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Delivery Slot Booking */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg p-4 sm:p-6">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E5E7EB]">
              <span className="w-7 h-7 rounded-md bg-[#0D9488] text-white text-xs font-bold flex items-center justify-center tabular-nums">
                2
              </span>
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Delivery Slot Booking
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Choose your preferred neighborhood delivery window
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Morning Slot */}
              <label
                className={`relative flex items-start gap-3.5 p-4 rounded-lg border cursor-pointer transition-colors ${
                  deliverySlot === 'morning'
                    ? 'border-[#0D9488] bg-[#F0FDFA]'
                    : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]'
                }`}
              >
                <input
                  type="radio"
                  name="delivery-slot"
                  value="morning"
                  checked={deliverySlot === 'morning'}
                  onChange={() => setDeliverySlot('morning')}
                  className="mt-1 accent-[#0D9488]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Sun
                      className={`w-4 h-4 ${
                        deliverySlot === 'morning' ? 'text-[#0D9488]' : 'text-[#F59E0B]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-[#111827]">
                      Morning Slot
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0F766E] tabular-nums">
                    7:00 AM - 10:00 AM
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Ideal for fresh milk, staples & morning prep
                  </p>
                </div>
              </label>

              {/* Evening Slot */}
              <label
                className={`relative flex items-start gap-3.5 p-4 rounded-lg border cursor-pointer transition-colors ${
                  deliverySlot === 'evening'
                    ? 'border-[#0D9488] bg-[#F0FDFA]'
                    : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]'
                }`}
              >
                <input
                  type="radio"
                  name="delivery-slot"
                  value="evening"
                  checked={deliverySlot === 'evening'}
                  onChange={() => setDeliverySlot('evening')}
                  className="mt-1 accent-[#0D9488]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Clock
                      className={`w-4 h-4 ${
                        deliverySlot === 'evening' ? 'text-[#0D9488]' : 'text-[#4B5563]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-[#111827]">
                      Evening Slot
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0F766E] tabular-nums">
                    3:00 PM - 6:00 PM
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Convenient afternoon & evening doorstep drop
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Step 3: Payment Methods */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg p-4 sm:p-6">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E5E7EB]">
              <span className="w-7 h-7 rounded-md bg-[#0D9488] text-white text-xs font-bold flex items-center justify-center tabular-nums">
                3
              </span>
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Payment Method
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Select how you would like to pay for this order
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {/* Cash on Delivery */}
              <div
                className={`rounded-lg border transition-colors ${
                  paymentMethod === 'cod'
                    ? 'border-[#0D9488] bg-[#F0FDFA]/50'
                    : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <label className="flex items-center gap-3.5 p-4 cursor-pointer">
                  <input
                    type="radio"
                    name="payment-method"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="accent-[#0D9488]"
                  />
                  <Banknote className="w-5 h-5 text-[#0D9488] shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-[#111827]">
                      Cash on Delivery (COD)
                    </span>
                    <p className="text-xs text-[#6B7280]">
                      Pay in cash or scan store QR upon delivery
                    </p>
                  </div>
                </label>
              </div>

              {/* UPI */}
              <div
                className={`rounded-lg border transition-colors ${
                  paymentMethod === 'upi'
                    ? 'border-[#0D9488] bg-[#F0FDFA]/50'
                    : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <label className="flex items-center gap-3.5 p-4 cursor-pointer">
                  <input
                    type="radio"
                    name="payment-method"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="accent-[#0D9488]"
                  />
                  <Smartphone className="w-5 h-5 text-[#0D9488] shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-[#111827]">
                      UPI (GPay, PhonePe, Paytm)
                    </span>
                    <p className="text-xs text-[#6B7280]">
                      Pay via UPI ID or scan Store QR Code
                    </p>
                  </div>
                </label>
                {paymentMethod === 'upi' && (
                  <div className="px-4 pb-4 pt-1 sm:pl-12 space-y-4">
                    {/* UPI ID vs QR Code Choice */}
                    <div
                      role="radiogroup"
                      aria-label="Choose UPI payment option"
                      className="grid grid-cols-2 gap-2 max-w-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setUpiSubMethod('id');
                          setValidationError(null);
                        }}
                        className={`h-10 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          upiSubMethod === 'id'
                            ? 'bg-white text-[#0F766E] border-[#0D9488] ring-1 ring-[#0D9488]'
                            : 'bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB] hover:bg-white hover:text-[#111827]'
                        }`}
                      >
                        <AtSign className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Enter UPI ID</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUpiSubMethod('qr');
                          setValidationError(null);
                        }}
                        className={`h-10 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          upiSubMethod === 'qr'
                            ? 'bg-white text-[#0F766E] border-[#0D9488] ring-1 ring-[#0D9488]'
                            : 'bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB] hover:bg-white hover:text-[#111827]'
                        }`}
                      >
                        <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Scan QR Code</span>
                      </button>
                    </div>

                    {upiSubMethod === 'id' ? (
                      <div>
                        <label
                          htmlFor="chk-upi-id"
                          className="block text-xs font-semibold text-[#374151] mb-1.5"
                        >
                          Enter Your UPI ID *
                        </label>
                        <input
                          id="chk-upi-id"
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@okaxis"
                          className="w-full max-w-sm h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                        />
                        <p className="mt-1.5 text-[11px] text-[#6B7280]">
                          Supports @okaxis, @okicici, @ybl, @paytm, @ibl
                          {storePaymentSettings?.upiId
                            ? ` · Payee: ${storePaymentSettings.merchantName} (${storePaymentSettings.upiId})`
                            : ''}
                        </p>
                      </div>
                    ) : storePaymentSettings?.upiId ? (
                      (() => {
                        const upiPayUri = `upi://pay?pa=${encodeURIComponent(
                          storePaymentSettings.upiId
                        )}&pn=${encodeURIComponent(
                          storePaymentSettings.merchantName
                        )}&am=${grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(
                          'Near by Store Grocery Order'
                        )}`;

                        return (
                          <div className="max-w-md bg-white border border-[#E5E7EB] rounded-lg p-4">
                            <div className="flex flex-col sm:flex-row items-center gap-4">
                              <div className="p-2.5 bg-white border border-[#E5E7EB] rounded-lg shrink-0">
                                <QRCodeSVG
                                  value={upiPayUri}
                                  size={132}
                                  level="M"
                                  bgColor="#FFFFFF"
                                  fgColor="#111827"
                                />
                              </div>

                              <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
                                <div>
                                  <span className="inline-block px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded tabular-nums">
                                    Pay ₹{grandTotal}
                                  </span>
                                  <p className="text-xs font-bold text-[#111827] mt-1.5">
                                    {storePaymentSettings.merchantName}
                                  </p>
                                  <p className="text-[11px] text-[#6B7280]">
                                    Scan with GPay, PhonePe, Paytm or BHIM
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F4F6F8] border border-[#E5E7EB] rounded-md text-xs font-medium text-[#111827] max-w-full">
                                    <span className="truncate">
                                      {storePaymentSettings.upiId}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard
                                          ?.writeText(storePaymentSettings.upiId)
                                          .then(() => {
                                            setCopiedUpiId(true);
                                            window.setTimeout(
                                              () => setCopiedUpiId(false),
                                              2000
                                            );
                                          })
                                          .catch(() => {});
                                      }}
                                      aria-label="Copy store UPI ID"
                                      className="text-[#0D9488] hover:text-[#0F766E] cursor-pointer p-0.5 shrink-0"
                                    >
                                      {copiedUpiId ? (
                                        <Check className="w-3.5 h-3.5" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>

                                  <a
                                    href={upiPayUri}
                                    className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md"
                                  >
                                    Open UPI App
                                  </a>
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] space-y-3">
                              <div>
                                <label
                                  htmlFor="chk-qr-ref"
                                  className="block text-xs font-semibold text-[#374151] mb-1"
                                >
                                  UPI Transaction / UTR Ref No. (Optional)
                                </label>
                                <input
                                  id="chk-qr-ref"
                                  type="text"
                                  maxLength={35}
                                  value={qrReferenceId}
                                  onChange={(e) => setQrReferenceId(e.target.value)}
                                  placeholder="e.g. 412398765432"
                                  className="w-full h-9 px-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] tabular-nums focus:bg-white focus:outline-none focus:border-[#0D9488]"
                                />
                              </div>

                              <label className="flex items-start gap-2.5 text-xs text-[#111827] cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={qrPaymentConfirmed}
                                  onChange={(e) => {
                                    setQrPaymentConfirmed(e.target.checked);
                                    if (e.target.checked) setValidationError(null);
                                  }}
                                  className="mt-0.5 accent-[#0D9488]"
                                />
                                <span className="font-medium">
                                  I have completed the UPI QR payment of{' '}
                                  <strong className="tabular-nums">₹{grandTotal}</strong>{' '}
                                  to {storePaymentSettings.upiId}
                                </span>
                              </label>
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="max-w-md px-4 py-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] leading-relaxed">
                        <strong>Store UPI QR is not configured yet.</strong> The store admin has not saved their receiving UPI ID in the Admin Portal. Please select <strong>Enter UPI ID</strong>, <strong>Cash on Delivery (COD)</strong>, or <strong>Card</strong>.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Credit / Debit / ATM Card */}
              <div
                className={`rounded-lg border transition-colors ${
                  paymentMethod === 'card'
                    ? 'border-[#0D9488] bg-[#F0FDFA]/50'
                    : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <label className="flex items-center gap-3.5 p-4 cursor-pointer">
                  <input
                    type="radio"
                    name="payment-method"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="accent-[#0D9488]"
                  />
                  <CreditCard className="w-5 h-5 text-[#0D9488] shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-[#111827]">
                      Credit / Debit / ATM Card
                    </span>
                    <p className="text-xs text-[#6B7280]">
                      Visa, Mastercard, RuPay supported
                    </p>
                  </div>
                </label>

                {paymentMethod === 'card' && (
                  <div className="px-4 pb-4 pt-1 sm:pl-12 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-card-number"
                        className="block text-xs font-semibold text-[#374151] mb-1.5"
                      >
                        Card Number *
                      </label>
                      <input
                        id="chk-card-number"
                        type="text"
                        inputMode="numeric"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) =>
                          setCardNumber(formatCardNumber(e.target.value))
                        }
                        placeholder="4532 8910 2345 6789"
                        className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="chk-card-expiry"
                        className="block text-xs font-semibold text-[#374151] mb-1.5"
                      >
                        Expiry (MM/YY) *
                      </label>
                      <input
                        id="chk-card-expiry"
                        type="text"
                        inputMode="numeric"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                        placeholder="08/28"
                        className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="chk-card-cvv"
                        className="block text-xs font-semibold text-[#374151] mb-1.5"
                      >
                        CVV *
                      </label>
                      <input
                        id="chk-card-cvv"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) =>
                          setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="•••"
                        className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-lg p-5">
          <h2 className="text-base font-bold text-[#111827] pb-3.5 border-b border-[#E5E7EB]">
            Order Summary ({totalItems} {totalItems === 1 ? 'item' : 'items'})
          </h2>

          {/* Itemized List */}
          <ul className="divide-y divide-[#F3F4F6] max-h-64 overflow-y-auto my-2">
            {items.map(({ product, quantity }) => (
              <li
                key={product.id}
                className="py-2.5 flex items-start justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#111827] truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-[#6B7280] tabular-nums">
                    {quantity} × ₹{product.sellingPrice} · {product.unit}
                  </p>
                </div>
                <span className="font-semibold text-[#111827] tabular-nums shrink-0">
                  ₹{product.sellingPrice * quantity}
                </span>
              </li>
            ))}
          </ul>

          {/* Selected Slot Preview */}
          <div className="py-3 border-t border-b border-[#E5E7EB] text-xs space-y-1">
            <div className="flex items-center justify-between text-[#4B5563]">
              <span>Selected Slot</span>
              <span className="font-semibold text-[#111827] tabular-nums">
                {deliverySlot === 'morning'
                  ? '7:00 AM - 10:00 AM'
                  : '3:00 PM - 6:00 PM'}
              </span>
            </div>
          </div>

          {/* Totals */}
          <div className="py-3.5 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#4B5563]">
              <span>Subtotal</span>
              <span className="font-medium text-[#111827] tabular-nums">
                ₹{subtotal}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#4B5563]">
              <span>Delivery Fee</span>
              <span
                className={`font-medium tabular-nums ${
                  deliveryFee === 0 ? 'text-[#0D9488]' : 'text-[#111827]'
                }`}
              >
                {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
              </span>
            </div>
            {totalSavings > 0 && (
              <div className="flex items-center justify-between text-[#0D9488]">
                <span>MRP Savings</span>
                <span className="font-semibold tabular-nums">-₹{totalSavings}</span>
              </div>
            )}
            <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between text-base font-bold text-[#111827]">
              <span>Grand Total</span>
              <span className="tabular-nums">₹{grandTotal}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPlacingOrder}
            className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0D9488]"
          >
            {isPlacingOrder && (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            )}
            <span>{isPlacingOrder ? 'Placing Order...' : 'Confirm & Place Order'}</span>
          </button>
        </aside>
      </form>
    </main>
  );
}

import { useState } from "react";

const PACKAGES = [
  {
    id: "STARTER",
    name: "Starter Pack",
    credits: 10,
    priceLabel: "$10.00",
    description: "Great for trying out AI music tracks",
  },
  {
    id: "PRO",
    name: "Pro Pack",
    credits: 250,
    priceLabel: "$20.00",
    description: "Best value for frequent track creation",
    badge: "Best Value",
  },
];

export function StripeCheckout() {
  const [selectedPackageId, setSelectedPackageId] = useState("STARTER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const API_BASE = import.meta.env.VITE_HTTP || "http://localhost:8081";

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);

    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please sign in before purchasing credits.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/api/payment/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ packageId: selectedPackageId }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Server returned ${response.status}: ${errorText || "Failed to create Stripe checkout session."}`
        );
      }

      const data = await response.json();
      const redirectUrl = data.checkoutUrl || data.url;

      if (redirectUrl) {
        window.location.href = redirectUrl;
      } else {
        throw new Error("No checkout URL returned by server.");
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center mt-10">
      <div className="w-12 h-12 rounded-xl bg-violet-600 flex items-center justify-center text-white font-bold text-xl mx-auto shadow-sm mb-4">
        💳
      </div>

      <h2 className="text-xl font-bold text-slate-900 mb-1.5">Buy Credits</h2>
      <p className="text-xs text-slate-500 mb-6">
        Select a credit pack to generate more AI soundscapes and tracks.
      </p>

      <div className="space-y-3 mb-6 text-left">
        {PACKAGES.map((pkg) => {
          const isSelected = selectedPackageId === pkg.id;
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => setSelectedPackageId(pkg.id)}
              className={`w-full p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                isSelected
                  ? "border-violet-600 bg-violet-50/60 ring-2 ring-violet-600/15"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {pkg.name}
                  </span>
                  {pkg.badge && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                      {pkg.badge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {pkg.description}
                </p>
              </div>

              <div className="text-right shrink-0 ml-4">
                <div className="text-sm font-bold text-violet-700">
                  {pkg.credits} Credits
                </div>
                <div className="text-xs font-medium text-slate-600">
                  {pkg.priceLabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 p-3 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg text-center">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-medium py-3 text-sm shadow-xs transition-all duration-200 cursor-pointer disabled:opacity-50"
      >
        {loading
          ? "Redirecting to Stripe..."
          : `Proceed to Checkout (${selectedPackageId})`}
      </button>
    </div>
  );
}
"use client";

import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Minus, Search, Trash2, ShoppingCart, CreditCard, Banknote, Tag, User, X, Sparkles } from "lucide-react";
import { checkoutOrder, CartItem } from "@/app/actions/pos";
import { searchCustomerByPhone, searchCustomers } from "@/app/actions/crm";
import { closeShift } from "@/app/actions/shift";
import CloseShiftDialog from "./close-shift-dialog";
import { PaymentMethod } from "@prisma/client";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";

export default function POSInterface({ 
  products, 
  branchId, 
  promotions = [], 
  shiftId,
  userRole = "CASHIER"
}: { 
  products: any[], 
  branchId: string, 
  promotions?: any[], 
  shiftId?: string,
  userRole?: string
}) {
  const t = useTranslations("pos");
  const tCommon = useTranslations("common");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedPromoId, setSelectedPromoId] = useState<string>("none");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customer, setCustomer] = useState<any>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Derive categories from products
  const categories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach(p => {
      if (p.category?.name) cats.add(p.category.name);
    });
    return ["All", ...Array.from(cats)];
  }, [products]);

  const [activeTab, setActiveTab] = useState("All");

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                          p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === "All" || p.category?.name === activeTab;
    return matchesSearch && matchesTab;
  });

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => 
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, {
        id: crypto.randomUUID(),
        productId: product.id,
        name: product.name,
        price: Number(product.price),
        quantity: 1
      }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev
        .map(item => {
          if (item.productId === productId) {
            const newQ = item.quantity + delta;
            return newQ > 0 ? { ...item, quantity: newQ } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null);
    });
  };

  const removeItem = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
  };

  const handlePhoneInput = async (val: string) => {
    setCustomerPhone(val);
    const cleanVal = val.trim();
    if (cleanVal.length >= 2) {
      const results = await searchCustomers(cleanVal);
      setSuggestions(results);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectCustomer = (c: any) => {
    setCustomer(c);
    setCustomerPhone(c.phone);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const clearCustomer = () => {
    setCustomer(null);
    setCustomerPhone("");
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // Calculate discount
  const activePromo = promotions.find(p => p.id === selectedPromoId);
  let discountAmount = 0;
  if (activePromo && (!activePromo.minOrderAmount || total >= Number(activePromo.minOrderAmount))) {
    if (activePromo.discountType === "PERCENTAGE") {
      discountAmount = total * (Number(activePromo.discountValue) / 100);
    } else {
      discountAmount = Number(activePromo.discountValue);
    }
  }
  
  const netTotal = total - discountAmount;

  const handleCheckout = async (method: PaymentMethod) => {
    if (cart.length === 0) return;
    setLoading(true);

    const res = await checkoutOrder({
      items: cart,
      branchId,
      paymentMethod: method,
      promotionId: selectedPromoId !== "none" ? selectedPromoId : undefined,
      customerId: customer?.id
    });

    setLoading(false);
    if (res.success) {
      const earned = res.data?.earnedPoints;
      const ptsMsg = earned ? ` (+${earned} ${t("points_label")})` : "";
      alert(t("checkout_success", { orderNumber: res.data?.orderNumber || "" }) + ptsMsg);
      setCart([]);
    } else {
      alert(t("checkout_failed", { error: res.error || "Unknown error" }));
    }
  };

  return (
    <div className="flex h-full gap-4">
      {/* Products Section */}
      <div className="flex-1 flex flex-col bg-white dark:bg-gray-900 rounded-xl border shadow-sm overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input 
              placeholder={t("search_placeholder")} 
              className="pl-9 bg-gray-50/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {shiftId && <CloseShiftDialog shiftId={shiftId} userRole={userRole} />}
        </div>

        <Tabs defaultValue="All" value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <ScrollArea className="w-full whitespace-nowrap pb-2">
            <TabsList className="w-full justify-start inline-flex h-10 items-center bg-transparent p-0">
              {categories.map(cat => (
                <TabsTrigger 
                  key={cat} 
                  value={cat}
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4"
                >
                  {cat === "All" ? t("all_categories") : cat}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollArea>
          
          <ScrollArea className="flex-1 mt-4 -mr-4 pr-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pb-4">

              {filteredProducts.map((product) => {
                const stock = product.stock?.[0]?.quantity || 0;
                return (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                    key={product.id}
                    onClick={() => {
                      if (stock <= 0) return;
                      addToCart(product);
                    }}
                    className={`border rounded-xl p-4 flex flex-col gap-2 cursor-pointer transition-all duration-300 ${
                      stock > 0 
                        ? "hover:border-primary/50 hover:shadow-md bg-white dark:bg-gray-800 hover:-translate-y-1" 
                        : "opacity-50 bg-gray-50 dark:bg-gray-900 cursor-not-allowed"
                    }`}
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 leading-snug">{product.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1 font-mono">{product.sku}</p>
                    </div>
                    <div className="flex items-end justify-between mt-2">
                      <span className="font-bold text-primary text-lg">฿{Number(product.price).toFixed(2)}</span>
                      <span className={`text-xs px-2 py-1 rounded-md font-medium ${stock > 10 ? "bg-green-100 text-green-700" : stock > 0 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                        {stock > 0 ? t("in_stock", { count: stock }) : t("out_of_stock")}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
            {filteredProducts.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-gray-500 py-12">
                <ShoppingCart className="h-12 w-12 text-gray-300 mb-4" />
                <p>{t("no_products")}</p>
              </div>
            )}
          </ScrollArea>
        </Tabs>
      </div>

      {/* Cart Section */}
      <div className="flex flex-col bg-white dark:bg-gray-900 rounded-xl border shadow-sm overflow-hidden w-80">
        <div className="p-4 border-b bg-gray-50/50 dark:bg-gray-900/50 space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" /> {t("current_order")}
          </h2>
          
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input 
                  placeholder={t("customer_phone_placeholder")} 
                  value={customerPhone}
                  onChange={e => handlePhoneInput(e.target.value)}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowSuggestions(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => setShowSuggestions(false), 250);
                  }}
                  className="h-8 text-sm pr-7"
                  onKeyDown={async (e) => {
                    if (e.key === "Enter" && customerPhone) {
                      setCustomerLoading(true);
                      const res = await searchCustomerByPhone(customerPhone);
                      if (res) {
                        selectCustomer(res);
                      } else {
                        alert(t("customer_not_found"));
                      }
                      setCustomerLoading(false);
                    }
                  }}
                />
                {customerPhone && (
                  <button
                    type="button"
                    onClick={clearCustomer}
                    className="absolute right-2 top-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button 
                size="sm" 
                variant="outline" 
                className="h-8 text-xs shrink-0"
                disabled={customerLoading || !customerPhone}
                onClick={async () => {
                  setCustomerLoading(true);
                  const res = await searchCustomerByPhone(customerPhone);
                  if (res) {
                    selectCustomer(res);
                  } else {
                    alert(t("customer_not_found"));
                  }
                  setCustomerLoading(false);
                }}
              >
                {customerLoading ? tCommon("loading") : t("find")}
              </Button>
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-gray-800 border rounded-lg shadow-xl z-50 overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
                <div className="px-3 py-1 bg-gray-50 dark:bg-gray-900/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {t("suggestions_title")}
                </div>
                {suggestions.map((s) => (
                  <div
                    key={s.id}
                    onMouseDown={() => selectCustomer(s)}
                    className="p-2 hover:bg-primary/5 cursor-pointer flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                        <span className="font-mono">{s.phone}</span>
                        {(s.firstName || s.lastName) && (
                          <span className="text-[11px] font-normal text-muted-foreground truncate">
                            ({s.firstName} {s.lastName || ""})
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900/50">
                        ⭐ {s.points} {t("points_label")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {customer && (
            <div className="text-sm bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5 font-semibold text-primary text-sm">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{customer.firstName ? `${customer.firstName} ${customer.lastName || ""}` : "Member"}</span>
                </div>
                <div className="text-xs text-muted-foreground font-mono">
                  {customer.phone}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <div className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-900">
                    ⭐ {customer.points} {t("points_label")}
                  </div>
                  <div className="text-[10px] text-muted-foreground uppercase font-semibold mt-0.5">
                    {t("member_tier")}: {customer.tier}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 rounded-full text-muted-foreground hover:text-red-600 cursor-pointer"
                  onClick={clearCustomer}
                  title={t("clear_customer")}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
        
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-3">
            <AnimatePresence>
              {cart.map((item) => (
                <motion.div 
                  key={item.productId} 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-center justify-between gap-2 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg border border-transparent hover:border-gray-200 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate text-gray-900 dark:text-gray-100">{item.name}</p>
                    <p className="text-xs text-primary font-medium">฿{item.price.toFixed(2)}</p>
                  </div>
                  
                  <div className="flex items-center gap-2 bg-white dark:bg-gray-900 rounded-md border p-1 shadow-sm">
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6 rounded hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQuantity(item.productId, -1);
                      }}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-sm w-6 text-center font-medium select-none">{item.quantity}</span>
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6 rounded hover:bg-green-50 hover:text-green-600 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQuantity(item.productId, 1);
                      }}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  <div className="w-16 text-right font-bold text-sm">
                    ฿{(item.price * item.quantity).toFixed(2)}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </ScrollArea>

        <div className="p-4 border-t bg-gray-50/50 dark:bg-gray-900/50 space-y-4">
          {promotions.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <Tag className="h-3 w-3" /> {t("apply_promotion")}
              </label>
              <Select value={selectedPromoId} onValueChange={v => setSelectedPromoId(v || "none")}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder={t("apply_promotion")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("no_promotion")}</SelectItem>
                  {promotions.map(promo => (
                    <SelectItem key={promo.id} value={promo.id}>
                      {promo.name} 
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>{t("subtotal")}</span>
              <span>฿{total.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-green-600 font-medium">
                <span>{t("discount")}</span>
                <span>- ฿{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-lg font-bold pt-2 border-t mt-2">
              <span>{t("total")}</span>
              <span className="text-primary">฿{netTotal.toFixed(2)}</span>
            </div>
            {customer && netTotal >= 10 && (
              <div className="flex justify-between items-center text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-md border border-amber-200 dark:border-amber-900/50 mt-1">
                <span className="flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  แต้มที่จะได้รับ (฿10 = 1 แต้ม):
                </span>
                <span className="font-bold text-sm">+{Math.floor(netTotal / 10)} แต้ม</span>
              </div>
            )}
          </div>
          
          <div className="p-4 bg-white dark:bg-gray-900 border-t space-y-3">
            <Button 
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 shadow-lg shadow-primary/25 transition-all hover:scale-[1.02]" 
              size="lg"
              disabled={cart.length === 0 || loading}
              onClick={() => handleCheckout("CASH")}
            >
              <Banknote className="mr-2 h-6 w-6" />
              {t("pay_cash", { amount: netTotal.toFixed(2) })}
            </Button>
            <Button 
              className="w-full h-12 bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 shadow-md transition-all hover:scale-[1.02]"
              variant="outline"
              disabled={cart.length === 0 || loading}
              onClick={() => handleCheckout("CREDIT_CARD")}
            >
              <CreditCard className="mr-2 h-5 w-5" />
              {t("pay_card")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

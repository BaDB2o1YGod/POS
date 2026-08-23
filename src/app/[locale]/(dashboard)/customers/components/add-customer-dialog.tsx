"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { createCustomer } from "@/app/actions/crm";
import { useTranslations } from "next-intl";

export default function AddCustomerDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("NOT_SPECIFIED");
  const t = useTranslations("customers");
  const tCommon = useTranslations("common");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      alert(t("phone_error_10_digits"));
      return;
    }

    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      phone: cleanPhone,
      firstName: formData.get("firstName") as string,
      lastName: formData.get("lastName") as string,
      gender: gender !== "NOT_SPECIFIED" ? gender : undefined,
      email: formData.get("email") as string,
    };

    const res = await createCustomer(data);
    
    setLoading(false);
    if (res.success) {
      setOpen(false);
      setPhone("");
      setGender("NOT_SPECIFIED");
    } else {
      alert("Failed to add customer: " + res.error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val);
      if (!val) {
        setPhone("");
        setGender("NOT_SPECIFIED");
      }
    }}>
      <DialogTrigger 
        render={
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t("add_customer")}
          </Button>
        } 
      />
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t("add_new")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid gap-2">
            <Label htmlFor="phone">{t("phone_label")}</Label>
            <Input 
              id="phone" 
              name="phone" 
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder={t("phone_placeholder")} 
              maxLength={10}
              required 
            />
            {phone.length > 0 && phone.length < 10 && (
              <p className="text-xs text-amber-600">
                {t("phone_error_10_digits")} ({phone.length}/10)
              </p>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="firstName">{t("first_name")}</Label>
              <Input id="firstName" name="firstName" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lastName">{t("last_name")}</Label>
              <Input id="lastName" name="lastName" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="gender">{t("gender")}</Label>
              <Select value={gender} onValueChange={(val) => setGender(val || "NOT_SPECIFIED")}>
                <SelectTrigger id="gender">
                  <SelectValue placeholder={t("gender_placeholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NOT_SPECIFIED">{t("gender_not_specified")}</SelectItem>
                  <SelectItem value="MALE">{t("gender_male")}</SelectItem>
                  <SelectItem value="FEMALE">{t("gender_female")}</SelectItem>
                  <SelectItem value="OTHER">{t("gender_other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input 
                id="email" 
                name="email" 
                type="email" 
                placeholder={t("email_placeholder")} 
              />
            </div>
          </div>
          
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading || phone.length !== 10}>
              {loading ? tCommon("loading") : t("save_customer")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

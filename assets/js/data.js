/* =========================================================
   AM WEAR — بيانات المتجر (الملف الوحيد اللي بتتغير فيه المنتجات)
   عشان تضيف منتج جديد: ضيفه في AMW.PRODUCTS بنفس الشكل،
   وبكده بيظهر في المعرض والسلة تلقائيًا.
   ========================================================= */
(function (root) {
  var AMW = (root.AMW = root.AMW || {});

  AMW.CONFIG = {
    storeName: "AM WEAR",
    tagline: "البس اللي يعجبك بالسعر اللي يعجبك",
    whatsapp: "201031441064",
    whatsappDisplay: "01031441064",
    freeDeliveryArea: "المحلة الكبرى",
    freeDeliveryGov: "الغربية",
    currency: "ج"
  };

  /* أسعار الكميات: السعر بيتحدد على إجمالي القطع في السلة */
  AMW.PRICING = {
    compareAt: 1200, /* السعر الأصلي للقطعة قبل الخصم — اللي بيتكتب مشطوب */
    base: 899,
    tiers: [
      { min: 3, price: 699 },
      { min: 2, price: 799 },
      { min: 1, price: 899 }
    ]
  };

  AMW.COLORS = [
    { id: "black", name: "أسود", hex: "#111111" },
    { id: "offwhite", name: "أوف-وايت", hex: "#E7E3DA" }
  ];

  /* المقاسات المتاحة + جدول الأوزان (من كابتن البراند) */
  AMW.SIZES = ["L", "XL", "2XL", "3XL"];
  AMW.SIZE_CHART = [
    { size: "L", from: 60, to: 70 },
    { size: "XL", from: 70, to: 80 },
    { size: "2XL", from: 80, to: 90 },
    { size: "3XL", from: 90, to: 100 }
  ];
  AMW.MAX_WEIGHT = 100;

  AMW.PRODUCTS = [
    {
      id: "captain-tracksuit",
      name: "ترنج On الرياضي – تصميم سويسري فاخر",
      colorIds: ["black", "offwhite"],
      images: {
        black: [
          { src: "assets/img/black-front.jpg", label: "أمامي", alt: "ترنج On الرياضي الأسود — لقطة أمامية" },
          { src: "assets/img/black-back.jpg", label: "خلفي", alt: "ترنج On الرياضي الأسود — لقطة خلفية" },
          { src: "assets/img/detail-jacket.jpg", label: "الجاكيت", alt: "تفاصيل الجاكيت والسوستة" },
          { src: "assets/img/detail-pants.jpg", label: "البنطلون", alt: "تفاصيل البنطلون والخط الأبيض" }
        ],
        offwhite: [
          { src: "assets/img/off-front.jpg", label: "أمامي", alt: "ترنج On الرياضي الأوف-وايت — لقطة أمامية" },
          { src: "assets/img/off-back.jpg", label: "خلفي", alt: "ترنج On الرياضي الأوف-وايت — لقطة خلفية" }
        ]
      }
    }
  ];

  AMW.GOVERNORATES = [
    "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الدقهلية", "الشرقية",
    "الغربية", "المنوفية", "كفر الشيخ", "البحيرة", "دمياط", "بورسعيد",
    "الإسماعيلية", "السويس", "شمال سيناء", "جنوب سيناء", "الفيوم", "بني سويف",
    "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "البحر الأحمر",
    "الوادي الجديد", "مطروح"
  ];
})(typeof globalThis !== "undefined" ? globalThis : this);

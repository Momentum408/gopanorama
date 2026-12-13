/*
 * GO Panorama Landscaping — business details.
 *
 * Fill these in once and they appear in the header call button, the mobile
 * call/quote bar, the footer, the homepage trust bar and the Google business
 * schema. Anything left empty ("") is simply hidden, so nothing fake shows.
 */
window.GP_BUSINESS = {
  name: "GO Panorama Landscaping",
  url: "https://century-landscapes.com/",
  phone: "(408) 483-9180", // from the CSLB license record
  email: "",            // e.g. "hello@example.com"
  license: "1034864",   // CSLB C27 Landscaping, active through 01/31/2028
  bonded: true,         // CSLB shows a $25,000 contractor's bond
  insured: false,       // set true once you confirm general liability insurance
  founded: "",          // CSLB license issued 2018; fill in if you want "Since ..." shown
  hours: "Mon–Sat, 8 am – 6 pm", // as listed on HomeAdvisor
  languages: "Se habla español",
  city: "San Jose",
  region: "CA",
  serviceArea: "the South Bay and greater Bay Area", // shown in the footer and trust bar
  yelp: "https://www.yelp.com/biz/go-panorama-landscaping-san-jose-2",
  instagram: "",
  google: ""            // Google Business Profile link
};

(() => {
  const biz = window.GP_BUSINESS;
  const digits = (biz.phone || "").replace(/\D/g, "");
  const tel = digits ? "tel:+" + (digits.length === 10 ? "1" + digits : digits) : "";

  const values = {
    phone: biz.phone,
    email: biz.email,
    license: biz.license ? "CSLB #" + biz.license : "",
    hours: biz.hours,
    languages: biz.languages,
    founded: biz.founded ? "Since " + biz.founded : "",
    serviceArea: biz.serviceArea,
    yelp: biz.yelp,
    instagram: biz.instagram,
    google: biz.google
  };

  // Fill [data-biz] slots; hide a slot (or its [data-biz-wrap] parent) when empty.
  document.querySelectorAll("[data-biz]").forEach(el => {
    const key = el.dataset.biz;
    const value = values[key];
    const wrap = el.closest("[data-biz-wrap]") || el;
    if (!value) { wrap.hidden = true; return; }
    wrap.hidden = false;
    if (el.tagName === "A") {
      if (key === "phone") el.href = tel;
      else if (key === "email") el.href = "mailto:" + value;
      else el.href = value;
    }
    if (!el.hasAttribute("data-biz-keep")) el.textContent = value;
  });
  const standing = biz.insured && biz.bonded ? "Licensed, bonded & insured" : biz.bonded ? "Licensed & bonded" : biz.insured ? "Licensed & insured" : "Licensed";
  document.querySelectorAll("[data-biz-standing]").forEach(el => { el.textContent = standing; });

  // Click-to-call next to the header quote button.
  const actions = document.querySelector(".mast .head-actions, .head-actions");
  if (tel && actions && !actions.querySelector(".head-call")) {
    const call = document.createElement("a");
    call.className = "head-call";
    call.href = tel;
    call.innerHTML = '<span aria-hidden="true">☎</span> <span class="head-call-number"></span>';
    call.querySelector(".head-call-number").textContent = biz.phone;
    call.setAttribute("aria-label", "Call " + biz.name + " at " + biz.phone);
    actions.prepend(call);
  }

  // Sticky call / quote bar on phones (skipped on the quote page itself).
  if (!document.body.hasAttribute("data-no-action-bar")) {
    const bar = document.createElement("nav");
    bar.className = "action-bar";
    bar.setAttribute("aria-label", "Contact GO Panorama");
    bar.innerHTML = (tel ? '<a class="action-call" href="' + tel + '">Call us</a>' : "") +
      '<a class="action-quote" href="contact.html">Get a free quote</a>';
    document.body.append(bar);
    document.body.classList.add("has-action-bar");
  }

  // LocalBusiness schema for search engines, built from the same details.
  const schema = {
    "@context": "https://schema.org",
    "@type": "LandscapingBusiness",
    name: biz.name,
    url: biz.url,
    image: biz.url + "assets/go-panorama-header-spaced.webp",
    logo: biz.url + "assets/028ee7aa0bcc.png",
    address: { "@type": "PostalAddress", addressLocality: biz.city, addressRegion: biz.region, addressCountry: "US" },
    areaServed: biz.serviceArea,
    sameAs: [biz.yelp, biz.instagram, biz.google].filter(Boolean)
  };
  if (biz.phone) schema.telephone = biz.phone;
  if (biz.email) schema.email = biz.email;
  if (biz.founded) schema.foundingDate = biz.founded;
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify(schema);
  document.head.append(ld);
})();

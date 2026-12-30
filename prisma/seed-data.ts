// Fictional Lebanese demo data. Names, contact details, prices, and equipment are illustrative.
// Staff addresses are constructed examples, not verified or owned mailboxes. Never send mail
// or call these numbers as part of the demo; any resemblance to real contacts is coincidental.
export const demoStaff = [
  { key: "owner", name: "Hasan Atwi", email: "owner@solarcare-demo.example.com", role: "OWNER" },
  { key: "rami", name: "Rami Haddad", email: "rami@solarcare-demo.example.com", role: "TECHNICIAN" },
  { key: "nour", name: "Nour Khoury", email: "nour@solarcare-demo.example.com", role: "TECHNICIAN" },
  { key: "ali", name: "Ali Hamdan", email: "ali@solarcare-demo.example.com", role: "TECHNICIAN" },
  { key: "mariam", name: "Mariam Daher", email: "mariam@solarcare-demo.example.com", role: "TECHNICIAN" },
] as const;

export const demoBusiness = {
  name: "Cedar Solar Care",
  email: demoStaff[0].email,
  phone: "+961 71 482 630",
} as const;

export const demoCustomers = [
  { name: "Hala Khoury", address: "Baabda, Pine Street, Khoury Building, 3rd floor, Mount Lebanon", phone: "+961 71 538 264" },
  { name: "Karim Saad", address: "Hamra, Makdessi Street, Saad Building, 5th floor, Beirut", phone: "+961 76 294 815" },
  { name: "Maya Nasser", address: "Haouch El Omara, Nasser residence, rooftop entrance, Zahle, Bekaa", phone: "+961 70 683 527" },
  { name: "Fadi Azar", address: "Sarba, Azar Building, 2nd floor, Jounieh, Keserwan", phone: "+961 3 472 896" },
  { name: "Rana Khalil", address: "Abra, Khalil residence, ground-floor entrance, Saida, South Lebanon", phone: "+961 81 359 642" },
  { name: "Omar Darwish", address: "El Mina, Darwish Building, 4th floor, Tripoli, North Lebanon", phone: "+961 71 864 239" },
  { name: "Rita Mansour", address: "Blat, Mansour residence, upper road, Byblos, Mount Lebanon", phone: "+961 76 521 784" },
  { name: "Bilal Saleh", address: "Habboush, Saleh Building, 1st floor, Nabatieh, South Lebanon", phone: "+961 70 946 358" },
  { name: "Lina Daher", address: "Broummana, Daher residence, garden entrance, Metn, Mount Lebanon", phone: "+961 3 628 417" },
  { name: "Samer Younes", address: "Jal El Bahr, Younes Building, 3rd floor, Tyre, South Lebanon", phone: "+961 81 742 593" },
  { name: "Dalia Farah", address: "Achrafieh, Sassine area, Farah Building, 6th floor, Beirut", phone: "+961 71 295 846" },
  { name: "Georges Abi Nader", address: "Batroun, Abi Nader residence, eastern entrance, North Lebanon", phone: "+961 76 638 492" },
  { name: "Nadine Chahine", address: "Aley, Chahine Building, 2nd floor, Mount Lebanon", phone: "+961 70 415 963" },
  { name: "Tarek Hajj", address: "Douris, Hajj residence, courtyard entrance, Baalbek, Bekaa", phone: "+961 3 857 624" },
  { name: "Jana Hamdan", address: "Choueifat, Hamdan Building, 4th floor, Mount Lebanon", phone: "+961 81 526 379" },
  { name: "Wissam Karam", address: "Antelias, Karam Building, 5th floor, Metn, Mount Lebanon", phone: "+961 71 649 285" },
  { name: "Layal Matar", address: "Bchamoun, Matar residence, upper terrace, Mount Lebanon", phone: "+961 76 873 541" },
  { name: "Ziad Sayegh", address: "Zgharta, Sayegh Building, 2nd floor, North Lebanon", phone: "+961 70 362 918" },
  { name: "Mariam Haidar", address: "Bint Jbeil, Haidar residence, front entrance, South Lebanon", phone: "+961 3 594 782" },
  { name: "Elie Saliba", address: "Hazmieh, Saliba Building, 3rd floor, Mount Lebanon", phone: "+961 81 687 435" },
] as const;

export const demoPlans = [
  { key: "basic", name: "Essential care", price: 120, currency: "USD", intervalMonths: 6, durationMonths: 12 },
  { key: "premium", name: "Premium care", price: 240, currency: "USD", intervalMonths: 3, durationMonths: 12 },
  { key: "monthly", name: "Monthly rooftop care", price: 480, currency: "USD", intervalMonths: 1, durationMonths: 12 },
  { key: "seasonal", name: "Seasonal care", price: 135, currency: "USD", intervalMonths: 1, durationMonths: 3 },
] as const;

// Customer index, panel brand/count/watts, inverter brand/watts, battery brand/count/volts/Ah.
export const demoSystems = [
  [0, "Jinko Solar", 12, 580, "Deye", 6000, "Pylontech", 2, 48, 100],
  [0, "LONGi", 8, 550, "Growatt", 5000, "Dyness", 1, 48, 100],
  [1, "Trina Solar", 8, 545, "Deye", 5000, "Pylontech", 2, 48, 100],
  [2, "JA Solar", 16, 550, "Sungrow", 8000, "Dyness", 3, 48, 100],
  [3, "Canadian Solar", 20, 550, "Deye", 10000, "Felicity Solar", 2, 48, 200],
  [4, "Jinko Solar", 10, 580, "Growatt", 5000, "Pylontech", 2, 48, 100],
  [5, "LONGi", 12, 550, "Deye", 6000, "Dyness", 2, 48, 100],
  [6, "Trina Solar", 14, 550, "Sungrow", 8000, "Pylontech", 3, 48, 100],
  [7, "JA Solar", 10, 545, "Growatt", 5000, "Felicity Solar", 1, 48, 200],
  [8, "Canadian Solar", 18, 550, "Deye", 10000, "Dyness", 4, 48, 100],
  [9, "Jinko Solar", 12, 580, "Deye", 6000, "Pylontech", 2, 48, 100],
  [9, "LONGi", 6, 550, "Growatt", 3000, "Dyness", 1, 48, 100],
  [10, "JA Solar", 8, 550, "Deye", 5000, "Dyness", 2, 48, 100],
  [11, "LONGi", 14, 550, "Growatt", 8000, "Pylontech", 3, 48, 100],
  [12, "Jinko Solar", 10, 580, "Deye", 6000, "Felicity Solar", 1, 48, 200],
  [13, "Trina Solar", 16, 550, "Deye", 8000, "Dyness", 4, 48, 100],
  [14, "Canadian Solar", 8, 550, "Growatt", 5000, "Pylontech", 2, 48, 100],
  [15, "JA Solar", 20, 550, "Sungrow", 10000, "Dyness", 4, 48, 100],
  [16, "LONGi", 12, 550, "Deye", 6000, "Pylontech", 2, 48, 100],
  [17, "Jinko Solar", 10, 580, "Growatt", 6000, "Felicity Solar", 1, 48, 200],
  [18, "Trina Solar", 8, 550, "Deye", 5000, "Dyness", 2, 48, 100],
  [19, "JA Solar", 16, 550, "Sungrow", 8000, "Pylontech", 3, 48, 100],
  [11, "Canadian Solar", 6, 550, "Growatt", 3000, "Dyness", 1, 48, 100],
  [19, "LONGi", 10, 550, "Deye", 6000, "Pylontech", 2, 48, 100],
] as const;

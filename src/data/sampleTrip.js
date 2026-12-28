export const CATEGORIES = [
  { id: "food", label: "Food & Dining", color: "#6366f1" },
  { id: "travel", label: "Cab & Travel", color: "#06b6d4" },
  { id: "stay", label: "Stay & Rent", color: "#8b5cf6" },
  { id: "groceries", label: "Groceries", color: "#10b981" },
  { id: "utilities", label: "Bills & Wi-Fi", color: "#f59e0b" },
  { id: "other", label: "Other", color: "#ec4899" },
];

export function createSampleSpace(id = "space-goa") {
  const members = [
    { id: "m-1", name: "Omkar", upi: "omkar@okaxis" },
    { id: "m-2", name: "Aarav", upi: "aarav@oksbi" },
    { id: "m-3", name: "Riya", upi: "" },
    { id: "m-4", name: "Sneha", upi: "" },
  ];

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const expenses = [
    {
      id: "exp-1",
      title: "Beachside Villa Booking",
      amount: 12000,
      category: "stay",
      paidBy: "m-1",
      splitMode: "equal",
      shares: { "m-1": 3000, "m-2": 3000, "m-3": 3000, "m-4": 3000 },
      splitBetween: ["m-1", "m-2", "m-3", "m-4"],
      createdAt: new Date(now - 2 * day).toISOString(),
      isSettlement: false,
    },
    {
      id: "exp-2",
      title: "Airport Cab & Toll",
      amount: 1800,
      category: "travel",
      paidBy: "m-2",
      splitMode: "equal",
      shares: { "m-1": 600, "m-2": 600, "m-3": 600 },
      splitBetween: ["m-1", "m-2", "m-3"],
      createdAt: new Date(now - 1 * day).toISOString(),
      isSettlement: false,
    },
    {
      id: "exp-3",
      title: "Seafood Dinner & Mocktails",
      amount: 3400,
      category: "food",
      paidBy: "m-3",
      splitMode: "equal",
      shares: { "m-1": 850, "m-2": 850, "m-3": 850, "m-4": 850 },
      splitBetween: ["m-1", "m-2", "m-3", "m-4"],
      createdAt: new Date(now - 6 * 3600 * 1000).toISOString(),
      isSettlement: false,
    },
    {
      id: "exp-4",
      title: "Snacks, Water & Breakfast",
      amount: 960,
      category: "groceries",
      paidBy: "m-4",
      splitMode: "equal",
      shares: { "m-1": 240, "m-2": 240, "m-3": 240, "m-4": 240 },
      splitBetween: ["m-1", "m-2", "m-3", "m-4"],
      createdAt: new Date(now - 2 * 3600 * 1000).toISOString(),
      isSettlement: false,
    },
  ];

  return {
    id,
    groupName: "Goa Weekend Getaway",
    currency: "₹",
    members,
    expenses,
  };
}

export function createBlankSpace(id = `space-${Date.now()}`, name = "New Space") {
  return {
    id,
    groupName: name,
    currency: "₹",
    members: [
      { id: "m-1", name: "You", upi: "" },
      { id: "m-2", name: "Friend", upi: "" },
    ],
    expenses: [],
  };
}
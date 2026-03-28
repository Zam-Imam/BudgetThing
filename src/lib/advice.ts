export function getBudgetAdvice(categoryName: string, overBudgetAmount: number): string {
  const amount = Math.abs(overBudgetAmount).toLocaleString("en-IN");
  
  const adviceMap: Record<string, string[]> = {
    "Food & Drinks": [
      `You're over by ₹${amount}. Try meal prepping on Sundays or setting a strict weekly limit for takeout.`,
      `Consider brewing your own coffee this week instead of hitting the cafe to save ₹${amount}.`,
      `Check your pantry before grocery shopping to avoid buying duplicates and cut down that ₹${amount} overage.`
    ],
    Transport: [
      `You spent ₹${amount} more than planned. Consider carpooling, biking, or taking public transit a few times a week.`,
      `Try grouping your errands together to save fuel and reduce that ₹${amount} excess.`
    ],
    Shopping: [
      `You're over your limit by ₹${amount}. Try a "24-hour rule" where you wait a day before buying non-essentials.`,
      `Look for second-hand alternatives or borrow items to reel in that ₹${amount} overspend.`
    ],
    Entertainment: [
      `You exceeded your fun budget by ₹${amount}. How about hosting a game night at home instead of going out?`,
      `Check out free local events or park activities this weekend to save ₹${amount}.`
    ],
    "Bills & Utilities": [
      `Utilities ran over by ₹${amount} this month. Remember to unplug idle electronics and adjust the thermostat slightly.`,
      `Consider reviewing your subscriptions. Could you cancel any unused services to save ₹${amount}?`
    ],
    Health: [
      `Health expenses went over by ₹${amount}. See if generic brand medicines or home workouts can help balance the budget.`,
    ],
    Education: [
      `You overshot by ₹${amount}. Look for free online courses, borrow books from the library, or buy used textbooks.`
    ],
    Other: [
      `Miscellaneous spending exceeded your limit by ₹${amount}. Try tracking every small purchase to see where the leaks are!`
    ]
  };

  const options = adviceMap[categoryName] || [
    `You exceeded your budget for ${categoryName} by ₹${amount}. Try pausing non-essential spending here for the rest of the month!`
  ];
  
  // Return a random tip from the options
  return options[Math.floor(Math.random() * options.length)];
}

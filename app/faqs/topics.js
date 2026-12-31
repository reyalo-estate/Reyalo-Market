export const topics = [
  { name: 'Shopping', items: [
    ['How do I find a product?', 'Choose a category in the navigation bar or search for a product name, such as “aloe” or “coffee mug”. Open the product card to see a larger image, description and price.', '/#products', 'Browse products'],
    ['What does the Sample label mean?', 'A sample illustrates the kind of product you might find here. You can save it or include it in an enquiry. Ask about availability before making plans around a sample.'],
    ['How do I save something for later?', 'Tap the heart on a product card. Tap it again to remove the item. Your wishlist stays in this browser, so it can look different on another device.', '/?view=wishlist', 'Open wishlist'],
    ['Where can I find discounts?', 'Open Deals to see products listed below their original price. Check the product page for the current price and discount.', '/deals', 'Explore deals']
  ]},
  { name: 'Cart & WhatsApp', items: [
    ['Can I shop without an account?', 'Yes. Select Add to Cart, then Continue as Guest. You can adjust quantities and send your cart to Reyalo Market on WhatsApp without signing in.'],
    ['Who receives my enquiry?', 'All product enquiries go to Reyalo Market at +91 7275331356. Our team checks the details with the vendor and replies to you.'],
    ['Do I need an account to pay?', 'Yes. Sign in or create a customer account under Buy Now. Pay Reyalo Market by UPI and submit the UTR. The Super Admin checks bank credit before dispatch.'],
    ['How do I send my cart on WhatsApp?', 'Open your cart, check the quantities and type any questions in the message box. Select Enquire on WhatsApp. Review the message and tap Send in WhatsApp.', '/checkout', 'Open cart'],
    ['Does sending an enquiry place an order?', 'No. The message starts a conversation with Reyalo Market. Confirm the available items, final price and delivery arrangements in the chat.'],
    ['What information goes into my WhatsApp message?', 'The draft includes product names, quantities, prices, subtotals, an estimated total and your question. Your saved address is not added automatically. You can edit the draft before sending.'],
    ['How do I change quantities or remove a product?', 'Use + or − beside a product in the cart. Choose Remove to take it out completely. The cart value and message update with your changes.', '/checkout', 'Review cart']
  ]},
  { name: 'My account', items: [
    ['How do I create an account?', 'Open Login, choose Create Account and enter your name, mobile number and a password of at least eight characters. Email is optional for customers and required for vendors.', '/dashboard', 'Go to login'],
    ['How do I sign in?', 'Use your registered mobile number or email address and password. Registration and sign-in do not require a one-time code.'],
    ['How do I update my contact details?', 'Sign in and select Edit next to My profile. Update your name, mobile number or delivery address, then select Save changes.', '/dashboard', 'My account']
  ]},
  { name: 'Delivery', items: [
    ['How do I check delivery time and charges?', 'Include your area and PIN code in your cart enquiry. Ask for the delivery estimate and any shipping charges for your selected products.', '/checkout', 'Ask from my cart'],
    ['Will all my products arrive together?', 'Different vendors may send separate parcels. Ask which products will ship together when you confirm the details on WhatsApp.'],
    ['Where can I find tracking details?', 'For an existing order in My Account, open Delivery details to see the courier and tracking number once the vendor adds them. For an enquiry made on WhatsApp, follow up in the same chat.', '/dashboard', 'My account']
  ]},
  { name: 'Selling on Reyalo', items: [
    ['How do I become a vendor?', 'Choose Create Account and select Vendor. After registration, an admin reviews your vendor profile. Once approved, you can add your first product from the vendor dashboard.', '/dashboard?role=vendor', 'Start registration'],
    ['Why is my product still pending?', 'Vendor approval and product approval are separate. Each new listing goes to the admin for review before shoppers can see it. Check the Products tab for its current status.'],
    ['How does vendor commission work?', 'Reyalo Market retains the agreed commission of each verified sale. The Super Admin transfers the balance to the vendor manually. Both dashboards show payout status.'],
    ['Can I edit my products and update stock?', 'Yes. Use Stock to change available units directly. Use Edit to change the name, image, description or price. These edits return the listing to admin review. A paused listing stays hidden until an admin resumes it.', '/vendor-preview', 'Preview the vendor dashboard']
  ]}
];

export function results(topic, query, tr=x=>x) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return topics.filter(group => !topic || group.name === topic).flatMap(group =>
    group.items.filter(([q,a]) => words.every(word =>
      [group.name,q,a,tr(group.name),tr(q),tr(a)].join(' ').toLowerCase().includes(word)
    )).map(item => ({topic:group.name, item}))
  );
}

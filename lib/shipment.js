export function shipmentStatus(subs) {
  const shipped = subs.filter(sub => sub.awb).length;
  if (!shipped) return 'Processing';
  return shipped === subs.length ? 'Shipped' : 'Partially shipped';
}

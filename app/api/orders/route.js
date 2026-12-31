import { me, fail } from '../../../lib/server.js';
import { Order } from '../../../lib/models.js';
import { shipmentStatus } from '../../../lib/shipment.js';

// Existing confirmed orders are retained for dispatch and tracking only.
export async function GET() {
  const u = await me();
  if (!u) return fail('Login first', 401);
  const scope = u.role === 'admin' ? {} : u.role === 'vendor' ? { 'subs.vendor': u._id } : { customer: u._id };
  const orders = await Order.find({ ...scope, status: 'Verified' })
    .select('name phone address deliveredAt items subs total createdAt').sort('-_id').lean();
  return Response.json(orders.map(order => {
    if (u.role === 'vendor') {
      order.items = order.items.filter(i => String(i.vendor) === u.id);
      order.subs = order.subs.filter(s => String(s.vendor) === u.id);
      delete order.total;
    }
    return { ...order, status: order.deliveredAt?'Delivered':shipmentStatus(order.subs) };
  }));
}

export async function PATCH(req) {
  const user = await me();
  if (user?.role !== 'vendor') return fail('Vendor only', 403);
  const body = await req.json().catch(() => null);
  const courier = typeof body?.courier === 'string' && body.courier.trim();
  const awb = typeof body?.awb === 'string' && body.awb.trim();
  if (!courier || !awb || typeof body.id !== 'string' || !/^[a-f0-9]{24}$/i.test(body.id)) {
    return fail('Order, courier and tracking number are required.');
  }
  const result = await Order.updateOne(
    { _id: body.id, deliveredAt:null,status: 'Verified', 'subs.vendor': user._id },
    { $set: { 'subs.$.courier': courier, 'subs.$.awb': awb, 'subs.$.status': 'Shipped' } }
  );
  if (!result.matchedCount) return fail('Shipment not found', 404);
  const row=await Order.findById(body.id).select('customer').lean();
  if(row)await Order.db.db.collection('marketNotices').insertOne({user:row.customer,date:new Date(),message:'Order #'+body.id.slice(-8)+' shipped via '+courier+'. Tracking '+awb}).catch(()=>{});
  return Response.json({});
}

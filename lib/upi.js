export const adminUpi='9129951356-2@ibl';
export const payeeName='Reyalo Market';
export function upiPayment(order){
  const params={pa:adminUpi,pn:payeeName,am:order.total.toFixed(2),cu:'INR',tr:order._id,tn:'Reyalo '+order._id};
  const query=Object.entries(params).map(([key,value])=>key+'='+encodeURIComponent(value)).join('&');
  return 'upi://pay?'+query;
}

const apps=[
  ['PhonePe','com.phonepe.app','phonepe://pay'],
  ['Google Pay','com.google.android.apps.nbu.paisa.user','gpay://upi/pay'],
  ['Paytm','net.one97.paytm','paytmmp://upi/pay'],
  ['BHIM','in.org.npci.upiapp','bhim://upi/pay']
];

export function upiApps(uri,userAgent){
  const query=uri.slice(uri.indexOf('?'));
  const android=/Android/i.test(userAgent);
  const ios=/iPhone|iPad|iPod/i.test(userAgent);
  const options=apps.map(([name,pkg,scheme])=>{
    const href=android?'intent://pay'+query+'#Intent;scheme=upi;package='+pkg+';end':ios?scheme+query:null;
    return {name,href};
  });
  return [...options,{name:'Other UPI apps',href:android||ios?uri:null}];
}

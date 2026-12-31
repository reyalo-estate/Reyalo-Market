import hindi from './hindi.json';

export const english=value=>value;
const get=text=>Object.hasOwn(hindi,text)?hindi[text]:null;
export function translate(value){
  if(typeof value!=='string'||!/[a-z]/i.test(value))return value;
  const input=value.trim(),text=input.replace(/\s+/g,' ');
  let out=get(text);
  if(!out&&text.length<900){
    const rules=[
      [/^Only (\d+) in stock$/,(_,n)=>'स्टॉक में सिर्फ़ '+n+' बचे हैं'],
      [/^(Tax|Credit|Net) (₹[^·]+)$/,(_,k,n)=>translate(k)+' '+n],
      [/^Cart, (\d+) items$/,(_,n)=>'कार्ट में '+n+' प्रोडक्ट'],
      [/^(Approve|Edit|Pause|Delete|Resume|Review) product$/,(_,v)=>'प्रोडक्ट · '+translate(v)],
      [/^Order #(\w+) marked delivered\. Return window: (\d+) days\.$/,(_,id,d)=>'ऑर्डर #'+id+' की डिलीवरी हो गई। वापसी के लिए '+d+' दिन हैं।'],
      [/^Order #(\w+) shipped via (.+)\. Tracking (.+)$/,(_,id,c,n)=>'ऑर्डर #'+id+' '+c+' से भेजा गया। ट्रैकिंग नंबर '+n],
      [/^Order #(\w+) confirmed\. Preview bonus ₹([\d.]+) and ([\d.]+) points\.$/,(_,id,n,p)=>'ऑर्डर #'+id+' की पुष्टि हुई। परीक्षण बोनस ₹'+n+' और '+p+' पॉइंट।'],
      [/^Order #(\w+) return (\w+)\. Returned quantities earn no bonus\.$/,(_,id,status)=>'ऑर्डर #'+id+' की वापसी '+(status==='accepted'?'स्वीकार':'अस्वीकार')+' हुई। लौटाए सामान पर बोनस नहीं मिलेगा।'],
      [/^Order #(\w+) (.+)$/,(_,id,v)=>'ऑर्डर #'+id+' '+translate(v)],
      [/^(.+) target: (\d+) more active buyers and ([\d.]+) BV\.$/,(_,name,n,bv)=>translate(name)+' के लिए '+n+' और सक्रिय खरीदार और '+bv+' BV चाहिए।'],
      [/^(.+) club preview credited for (.+)$/,(_,name,d)=>d+' में '+translate(name)+' क्लब का परीक्षण क्रेडिट मिला।'],
      [/^(withdraw|gift|spend) preview (.+)$/,(_,type,status)=>translate(type)+' का परीक्षण · '+translate(status[0].toUpperCase()+status.slice(1))],
      [/^Only (\d+) available. You already have (\d+) in your cart\.$/,(_,a,b)=>'सिर्फ '+a+' उपलब्ध हैं। कार्ट में पहले से '+b+' हैं।'],
      [/^Only (\d+) in stock$/,(_,n)=>'सिर्फ '+n+' स्टॉक में हैं'],
      [/^Minimum ₹(.+) and sufficient cash balance required$/,(_,n)=>'कम से कम ₹'+n+' और पर्याप्त नकद बैलेंस ज़रूरी है।'],
      [/^Minimum repurchase balance ₹(.+)$/,(_,n)=>'दोबारा खरीद के लिए कम से कम ₹'+n+' चाहिए।'],
      [/^Only after transferring (.+?) to (.+), enter the transfer reference. This button does not send money\.$/,(_,n,to)=>to+' को '+n+' भेजने के बाद ही संदर्भ डालें। इस बटन से पैसे नहीं भेजे जाते।'],
      [/^Confirm that (.+) was credited to (.+) with UTR (.+)\. Check your bank statement before releasing the order\.$/,(_,n,id,utr)=>'बैंक स्टेटमेंट में जाँचें कि '+id+' पर '+n+' मिले हैं और UTR '+utr+' है। फिर ऑर्डर मंज़ूर करें।'],
      [/^Scan to pay (.+) to (.+)$/,(_,amount,name)=>name+' को '+amount+' देने के लिए स्कैन करें'],
      [/^On a computer, scan the QR with (.+) on your phone\.$/,(_,a)=>'कंप्यूटर पर दिख रहा QR फ़ोन के '+translate(a)+' से स्कैन करें।'],
      [/^Last (\d+) days$/,(_,n)=>'पिछले '+n+' दिन'],
      [/^(\d+) stars$/,(_,n)=>n+' स्टार'],
      [/^(.+) · (.+)$/,(_,a,b)=>translate(a)+' · '+translate(b)],
      [/^(Club|View photo|Only|Photo|Increase|Decrease|View|Search results for|Maximum size is|Check percentage for|Check|Invalid|Saved for|Category|Product|Remove current|Products awaiting review|Products|Order receipt|Record an expense for|Remove from wishlist:|Save to wishlist:|Review photo by|Welcome,|Hi,) (.+)$/,(_,a,b)=>(get(a)||a)+' '+b],
      [/^(\d+) (orders|items|units|days|products|customers|live|pending|low stock|to dispatch|in stock)$/,(_,n,x)=>n+' '+translate(x)],
      [/^(.+) \((\d+)\)$/,(_,label,n)=>translate(label)+' ('+n+')'],
      [/^(.*?)([.:!?…↗→]+)$/,(_,a,b)=>get(a)?get(a)+' '+b:text]
    ];
    for(const [pattern,format] of rules)if(pattern.test(text)){out=text.replace(pattern,format);break}
  }
  return out?value.replace(input,()=>out):value;
}

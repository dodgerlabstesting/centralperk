import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import AWS from 'aws-sdk';

const uri = 'mongodb+srv://dodgerlabs_db_user:LxLEwUufwULWqFXH@cluster0.vsyzm6m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const dbName = 'Central-Perk-Cafe';

AWS.config.update({ region: 'ap-south-2' }); // Chennai (Tamil Nadu) region

export async function POST(req: Request) {
  try {
    const { id, status } = await req.json();
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);

    // Find the order to get the phone number
    const order = await db.collection('Orders').findOne({ id });

    await db.collection('Orders').updateOne({ id }, { $set: { status } });

    // Send SMS if status is 'ready'
    if (status === 'ready' && order && order.phno) {
      const sns = new AWS.SNS({ apiVersion: '2010-03-31' });
      const phoneNumber = `+91${order.phno}`;

      // 1. Set SMS type to Transactional for reliable delivery
      try {
        await sns.setSMSAttributes({
          attributes: { DefaultSMSType: 'Transactional' }
        }).promise();
      } catch (attrErr) {
        console.error('Error setting SMS attributes:', attrErr);
      }

      // 2. Check if phone number is opted out
      let isOptedOut = false;
      try {
        const optOutRes = await sns.checkIfPhoneNumberIsOptedOut({ phoneNumber }).promise();
  isOptedOut = optOutRes.isOptedOut ?? false;
      } catch (optErr) {
        console.error('Error checking phone opt-out:', optErr);
      }
      if (isOptedOut) {
        console.error('Phone number is opted out of SMS:', phoneNumber);
        await client.close();
        return NextResponse.json({ success: false, message: 'Phone number opted out of SMS' });
      }

      // 3. Publish SMS and log errors
      const params = {
        Message: 'Your order is ready! Please pick it up at Central Perk.',
        PhoneNumber: phoneNumber,
      };
      try {
        const publishRes = await sns.publish(params).promise();
        console.log('SNS publish result:', publishRes);
      } catch (snsErr) {
        console.error('SNS publish error:', snsErr);
        await client.close();
        return NextResponse.json({ success: false, message: 'SNS publish error', error: snsErr });
      }
    }

    await client.close();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to update order status' });
  }
}

/**
 * Fast2SMS WhatsApp Integration
 * Sends WhatsApp notifications using Fast2SMS API
 */

interface WhatsAppNotificationParams {
  phoneNumber: string;
  customerName: string;
  orderId: string;
  pickupLocation: string;
}

export async function sendOrderReadyWhatsApp({
  phoneNumber,
  customerName,
  orderId,
  pickupLocation,
}: WhatsAppNotificationParams): Promise<{ success: boolean; error?: string }> {
  try {
    const apiKey = process.env.FAST2SMS_API_KEY;

    if (!apiKey) {
      console.error('Fast2SMS API key not found in environment variables');
      return { success: false, error: 'API key not configured' };
    }

    // Fast2SMS WhatsApp API endpoint
    // Template variables: Var1 = customerName, Var2 = orderId, Var3 = pickupLocation
    const variables = `${customerName}|${orderId}|${pickupLocation}`;
    const messageId = '7205'; // message_id for order_pick_up_no_cta_4 template
    const cleanPhoneNumber = phoneNumber.replace(/\D/g, ''); // Remove non-numeric characters

    // Construct WhatsApp API URL with query parameters
    const url = `https://www.fast2sms.com/dev/whatsapp?authorization=${apiKey}&message_id=${messageId}&numbers=${cleanPhoneNumber}&variables_values=${encodeURIComponent(variables)}`;

    const response = await fetch(url, {
      method: 'GET',
    });

    const data = await response.json();

    if (data.return === true || data.status_code === 200) {
      return { success: true };
    } else {
      console.error('Fast2SMS API error:', data);
      return { 
        success: false, 
        error: data.message || 'Failed to send WhatsApp notification' 
      };
    }
  } catch (error) {
    console.error('Error sending WhatsApp notification:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

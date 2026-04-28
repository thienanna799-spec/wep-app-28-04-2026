/**
 * Telegram Bot Service
 * ─────────────────────────────────────────────────────────
 * Sends invoices and notifications to customers via Telegram Bot API.
 *
 * Setup:
 *   1. Create a Telegram bot via @BotFather → get TELEGRAM_BOT_TOKEN
 *   2. Set environment variables:
 *      TELEGRAM_BOT_TOKEN=<your_bot_token>
 *      TELEGRAM_DEFAULT_CHAT_ID=<default_chat_id>  (optional)
 *
 * Usage:
 *   - Customer needs to have a `telegramChatId` in the database
 *   - Or use the default chat ID for internal notifications
 */

const TELEGRAM_API = 'https://api.telegram.org/bot';

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN not set in environment');
  return token;
}

// ── Send Text Message ──────────────────────────────────────

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  parseMode: 'HTML' | 'Markdown' = 'HTML'
): Promise<boolean> {
  try {
    const token = getBotToken();
    const res = await fetch(`${TELEGRAM_API}${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: parseMode,
      }),
    });

    const data = await res.json() as any;
    if (!data.ok) {
      console.error('[Telegram] sendMessage failed:', data.description);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Telegram] sendMessage error:', err);
    return false;
  }
}

// ── Send PDF Document ──────────────────────────────────────

export async function sendTelegramDocument(
  chatId: string,
  pdfBuffer: Buffer,
  filename: string,
  caption?: string
): Promise<boolean> {
  try {
    const token = getBotToken();

    // Use FormData to send the PDF as a multipart upload
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', new Blob([pdfBuffer], { type: 'application/pdf' }), filename);
    if (caption) {
      formData.append('caption', caption);
      formData.append('parse_mode', 'HTML');
    }

    const res = await fetch(`${TELEGRAM_API}${token}/sendDocument`, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json() as any;
    if (!data.ok) {
      console.error('[Telegram] sendDocument failed:', data.description);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Telegram] sendDocument error:', err);
    return false;
  }
}

// ── Send Invoice Notification ──────────────────────────────

export interface InvoiceNotification {
  chatId: string;
  orderCode: string;
  customerName: string;
  totalPrice: string;
  deliveryStatus: string;
  driverName?: string;
  estimatedDelivery?: string;
}

/**
 * Sends a formatted invoice notification message + PDF attachment to a customer.
 */
export async function sendInvoiceNotification(
  notification: InvoiceNotification,
  pdfBuffer?: Buffer
): Promise<boolean> {
  const { chatId, orderCode, customerName, totalPrice, deliveryStatus, driverName, estimatedDelivery } = notification;

  // Build rich message
  const statusEmoji = deliveryStatus === 'dang_giao' ? '🚚' : deliveryStatus === 'giao_thanh_cong' ? '✅' : '📋';
  const statusLabel = {
    'dang_giao': 'Đang giao hàng',
    'giao_thanh_cong': 'Đã giao thành công',
    'cho_xuat_kho': 'Chờ xuất kho',
    'da_xuat_kho': 'Đã xuất kho',
  }[deliveryStatus] || deliveryStatus;

  let message = `${statusEmoji} <b>Thông báo đơn hàng</b>\n\n`;
  message += `📦 Mã đơn: <code>${orderCode}</code>\n`;
  message += `👤 Khách hàng: <b>${customerName}</b>\n`;
  message += `💰 Tổng tiền: <b>${totalPrice}</b>\n`;
  message += `📌 Trạng thái: <b>${statusLabel}</b>\n`;

  if (driverName) {
    message += `🚗 Tài xế: ${driverName}\n`;
  }
  if (estimatedDelivery) {
    message += `📅 Dự kiến giao: ${estimatedDelivery}\n`;
  }

  message += `\n<i>Cảm ơn quý khách đã sử dụng dịch vụ GEP Packaging!</i>`;

  // Send the text message first
  const textSent = await sendTelegramMessage(chatId, message);

  // Send PDF if available
  if (pdfBuffer) {
    const filename = `Bien_ban_giao_hang_${orderCode}.pdf`;
    const caption = `📄 Biên bản giao hàng ${orderCode}`;
    await sendTelegramDocument(chatId, pdfBuffer, filename, caption);
  }

  return textSent;
}

// ── Internal Staff Notification ────────────────────────────

/**
 * Sends a notification to internal staff group chat when order status changes.
 */
export async function notifyStaff(orderCode: string, status: string, updatedBy: string): Promise<void> {
  const chatId = process.env.TELEGRAM_STAFF_CHAT_ID;
  if (!chatId) return; // Skip if no staff chat configured

  const message = `📋 <b>Cập nhật đơn hàng</b>\n\n`
    + `Mã: <code>${orderCode}</code>\n`
    + `Trạng thái: <b>${status}</b>\n`
    + `Người cập nhật: ${updatedBy}`;

  await sendTelegramMessage(chatId, message);
}

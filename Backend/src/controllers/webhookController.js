import { verifyWebhook } from '@clerk/express/webhooks';
import User from '../models/User.js';
import { deleteUserAndData } from '../services/accountService.js';

/**
 * Receives Clerk webhooks. The signature is checked with CLERK_WEBHOOK_SIGNING_SECRET,
 * so only Clerk can call this. Handles:
 *   user.deleted → delete the HireLens user, their comparisons and uploaded files.
 */
export async function clerkWebhook(req, res) {
  let event;
  try {
    event = await verifyWebhook(req);
  } catch {
    return res.status(400).json({ success: false, message: 'Webhook verification failed' });
  }

  try {
    if (event.type === 'user.deleted' && event.data.id) {
      const user = await User.findOne({ clerkId: event.data.id });
      if (user) {
        const { comparisonsDeleted } = await deleteUserAndData(user);
        console.log(`Deleted user ${user._id} and ${comparisonsDeleted} comparisons (Clerk user.deleted)`);
      }
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('Clerk webhook failed:', error.message);
    // A 500 makes Clerk retry the webhook later.
    return res.status(500).json({ success: false, message: 'Webhook handling failed' });
  }
}

/* ==========================================================
   payment.js — creates a Razorpay order via the backend,
   opens Razorpay checkout, then verifies the payment.
   Requires the Razorpay checkout.js script tag on the page.
   ========================================================== */

function showFormMsg(el, message, type = 'error') {
  el.textContent = message;
  el.className = `form-msg ${type}`;
}

(async () => {
  const summaryBox = document.getElementById('payment-summary');
  const statusBox = document.getElementById('payment-status');
  if (!summaryBox) return;

  if (!BP.getToken()) {
    window.location.href = 'login.html?next=payment.html';
    return;
  }

  const courseId = new URLSearchParams(window.location.search).get('courseId');
  if (!courseId) {
    summaryBox.innerHTML = '<div class="empty-state"><h3>No course selected</h3></div>';
    return;
  }

  let orderInfo;
  try {
    orderInfo = await BP.api('/payment/create-order', {
      method: 'POST',
      auth: true,
      body: { courseId },
    });
  } catch (err) {
    summaryBox.innerHTML = `<div class="empty-state"><h3>Couldn't start checkout</h3><p>${BP.escapeHtml(err.message)}</p></div>`;
    return;
  }

  summaryBox.innerHTML = `
    <div class="form-card">
      <div class="eyebrow">Order summary</div>
      <h1 style="margin: 12px 0 4px;">${BP.escapeHtml(orderInfo.course.title)}</h1>
      <p class="sub">You're about to enroll in this course.</p>
      <div class="meta-row" style="border-top: 1px solid var(--line);">
        <span>Amount</span>
        <span style="font-family: var(--font-display); font-weight: 600; font-size: 1.2rem;">
          ${BP.formatPrice(orderInfo.amount / 100)}
        </span>
      </div>
      <button class="btn btn-accent btn-block" id="pay-btn" style="margin-top: 20px;">Pay and enroll</button>
      <div id="payment-status" class="form-msg"></div>
    </div>
  `;

  const statusEl = document.getElementById('payment-status');

  document.getElementById('pay-btn').addEventListener('click', () => {
    if (typeof Razorpay === 'undefined') {
      showFormMsg(statusEl, 'Payment gateway failed to load. Check your connection and try again.');
      return;
    }

    const rzp = new Razorpay({
      key: orderInfo.key,
      amount: orderInfo.amount,
      currency: orderInfo.currency,
      name: 'BuildPath',
      description: orderInfo.course.title,
      order_id: orderInfo.orderId,
      handler: async function (response) {
        try {
          await BP.api('/payment/verify', {
            method: 'POST',
            auth: true,
            body: {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          });
          showFormMsg(statusEl, 'Payment successful. Redirecting to your courses…', 'success');
          setTimeout(() => (window.location.href = 'my-courses.html'), 1200);
        } catch (err) {
          showFormMsg(statusEl, `Payment could not be verified: ${err.message}`);
        }
      },
      modal: {
        ondismiss: function () {
          showFormMsg(statusEl, 'Payment cancelled. You can try again anytime.');
        },
      },
      theme: { color: '#2F5D9F' },
    });

    rzp.open();
  });
})();

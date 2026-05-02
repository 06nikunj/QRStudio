/* ============================================
   QR Studio — app.js
   ============================================ */

// ---- STATE ----
var currentTab = 'url';
var currentEC  = 'L';
var isGenerated = false;
var debounceTimer = null;

// ---- TAB SWITCHING ----
function switchTab(btn, tab) {
  // Deactivate all tabs
  document.querySelectorAll('.tab').forEach(function(b) {
    b.classList.remove('active');
  });
  // Activate clicked tab
  btn.classList.add('active');

  // Hide all panels
  document.querySelectorAll('.tab-panel').forEach(function(p) {
    p.classList.add('hidden');
  });
  // Show selected panel
  document.getElementById('tab-' + tab).classList.remove('hidden');

  currentTab = tab;
  autoGen();
}

// ---- ERROR CORRECTION LEVEL ----
function setEC(btn) {
  document.querySelectorAll('.ec-btn').forEach(function(b) {
    b.classList.remove('active');
  });
  btn.classList.add('active');
  currentEC = btn.getAttribute('data-ec');
  autoGen();
}

// ---- COLLECT DATA FROM ACTIVE TAB ----
function getData() {
  switch (currentTab) {

    case 'url':
      return (document.getElementById('f-url').value || '').trim();

    case 'text':
      return (document.getElementById('f-text').value || '').trim();

    case 'phone': {
      var phone = (document.getElementById('f-phone').value || '').trim();
      return phone ? 'tel:' + phone : '';
    }

    case 'email': {
      var email = (document.getElementById('f-email').value || '').trim();
      if (!email) return '';
      var subj = encodeURIComponent((document.getElementById('f-subject').value || '').trim());
      var body = encodeURIComponent((document.getElementById('f-body').value || '').trim());
      var qs = '';
      if (subj || body) {
        qs += '?';
        if (subj) qs += 'subject=' + subj;
        if (subj && body) qs += '&';
        if (body) qs += 'body=' + body;
      }
      return 'mailto:' + email + qs;
    }

    case 'wifi': {
      var ssid = (document.getElementById('f-ssid').value || '').trim();
      if (!ssid) return '';
      var pass = document.getElementById('f-pass').value || '';
      var enc  = document.getElementById('f-enc').value;
      return 'WIFI:T:' + enc + ';S:' + ssid + ';P:' + pass + ';;';
    }

    case 'vcard': {
      var fn = (document.getElementById('f-fn').value || '').trim();
      var ln = (document.getElementById('f-ln').value || '').trim();
      if (!fn && !ln) return '';
      var vphone = (document.getElementById('f-vphone').value || '').trim();
      var vemail = (document.getElementById('f-vemail').value || '').trim();
      var vweb   = (document.getElementById('f-vweb').value || '').trim();
      var vc = 'BEGIN:VCARD\nVERSION:3.0\n';
      vc += 'FN:' + fn + ' ' + ln + '\n';
      vc += 'N:' + ln + ';' + fn + ';;;\n';
      if (vphone) vc += 'TEL:' + vphone + '\n';
      if (vemail) vc += 'EMAIL:' + vemail + '\n';
      if (vweb)   vc += 'URL:' + vweb + '\n';
      vc += 'END:VCARD';
      return vc;
    }

    default:
      return '';
  }
}

// ---- AUTO GENERATE (debounced) ----
function autoGen() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(generateQR, 80);
}

// ---- MAIN GENERATE FUNCTION ----
function generateQR() {
  var data = getData();

  var box         = document.getElementById('qr-box');
  var placeholder = document.getElementById('qr-placeholder');
  var qrOutput    = document.getElementById('qr-output');
  var canvas      = document.getElementById('qr-canvas');
  var status      = document.getElementById('qr-status');
  var statRow     = document.getElementById('stat-row');

  // If no data — show placeholder, disable buttons
  if (!data) {
    placeholder.style.display = '';
    qrOutput.style.display    = 'none';
    canvas.style.display      = 'none';
    box.classList.remove('has-qr');
    setButtons(false);
    status.textContent = 'Enter content on the left';
    statRow.innerHTML  = '';
    isGenerated        = false;
    return;
  }

  var size  = parseInt(document.getElementById('c-size').value);
  var dark  = document.getElementById('c-dark').value;
  var light = document.getElementById('c-light').value;

  var ecMap = {
    L: QRCode.CorrectLevel.L,
    M: QRCode.CorrectLevel.M,
    Q: QRCode.CorrectLevel.Q,
    H: QRCode.CorrectLevel.H
  };

  // Clear previous QR
  placeholder.style.display = 'none';
  canvas.style.display      = 'none';
  qrOutput.innerHTML        = '';

  // Generate new QR into the hidden div
  try {
    new QRCode(qrOutput, {
      text:           data,
      width:          size,
      height:         size,
      colorDark:      dark,
      colorLight:     light,
      correctLevel:   ecMap[currentEC] || QRCode.CorrectLevel.M
    });

    // QRCode.js renders an <img> or <canvas> — grab it and draw onto our canvas
    setTimeout(function() {
      var rendered = qrOutput.querySelector('img') || qrOutput.querySelector('canvas');
      if (!rendered) return;

      var src = rendered.tagName === 'IMG' ? rendered.src : rendered.toDataURL();

      var image = new Image();
      image.onload = function() {
        canvas.width  = size;
        canvas.height = size;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = light;
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(image, 0, 0, size, size);

        // Show our canvas, hide temp output
        canvas.style.display = 'block';
        box.classList.add('has-qr');
        setButtons(true);
        status.textContent = 'QR ready — scan or download!';
        statRow.innerHTML =
          '<div class="stat-pill">' + size + '×' + size + 'px</div>' +
          '<div class="stat-pill">EC: ' + currentEC + '</div>' +
          '<div class="stat-pill">' + data.length + ' chars</div>';
        isGenerated = true;
      };
      image.src = src;

    }, 80);

  } catch (e) {
    status.textContent = '⚠ Could not generate — content may be too long or invalid.';
    setButtons(false);
    isGenerated = false;
  }
}

// ---- ENABLE / DISABLE BUTTONS ----
function setButtons(enabled) {
  ['dl-png', 'dl-svg', 'cp-btn'].forEach(function(id) {
    document.getElementById(id).disabled = !enabled;
  });
}

// ---- DOWNLOAD PNG ----
function downloadPNG() {
  if (!isGenerated) return;
  var canvas = document.getElementById('qr-canvas');
  var a = document.createElement('a');
  a.download = 'qr-studio-code.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
  showToast('PNG downloaded!');
}

// ---- DOWNLOAD SVG ----
function downloadSVG() {
  if (!isGenerated) return;
  var size    = parseInt(document.getElementById('c-size').value);
  var light   = document.getElementById('c-light').value;
  var canvas  = document.getElementById('qr-canvas');
  var dataUrl = canvas.toDataURL('image/png');

  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" ' +
    'width="' + size + '" height="' + size + '" ' +
    'viewBox="0 0 ' + size + ' ' + size + '">' +
    '<rect width="' + size + '" height="' + size + '" fill="' + light + '"/>' +
    '<image width="' + size + '" height="' + size + '" href="' + dataUrl + '"/>' +
    '</svg>';

  var blob = new Blob([svg], { type: 'image/svg+xml' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.download = 'qr-studio-code.svg';
  a.href = url;
  a.click();
  URL.revokeObjectURL(url);
  showToast('SVG downloaded!');
}

// ---- COPY TO CLIPBOARD ----
function copyClipboard() {
  if (!isGenerated) return;
  var canvas = document.getElementById('qr-canvas');

  canvas.toBlob(function(blob) {
    try {
      navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]).then(function() {
        showToast('Copied to clipboard!');
      }).catch(function() {
        showToast('Copy failed — use Download PNG instead.');
      });
    } catch (e) {
      showToast('Clipboard not supported in this browser — use Download PNG.');
    }
  });
}

// ---- TOAST NOTIFICATION ----
function showToast(msg) {
  var toast    = document.getElementById('toast');
  var toastMsg = document.getElementById('toast-msg');
  toastMsg.textContent = msg;
  toast.classList.add('show');
  setTimeout(function() {
    toast.classList.remove('show');
  }, 2600);
}
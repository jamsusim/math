/* qr.js — 외부 API 없이 브라우저에서 바로 만드는 QR 코드 (byte 모드, 버전 1~10, 오류정정 M)
   인쇄물의 문제번호 QR 을 오프라인에서도 만들기 위해 직접 구현했다.
   QR.encode(text) -> {size, modules:[[0|1]]} , QR.svg(text, {module:3, quiet:4}) -> SVG 문자열 */
var QR = (function () {
  'use strict';

  // 버전별 [총 코드워드 수, 블록별 오류정정 코드워드 수, [[블록 수, 데이터 코드워드 수], ...]]
  var M_TABLE = {
    1: [26, 10, [[1, 16]]],
    2: [44, 16, [[1, 28]]],
    3: [70, 26, [[1, 44]]],
    4: [100, 18, [[2, 32]]],
    5: [134, 24, [[2, 43]]],
    6: [172, 16, [[4, 27]]],
    7: [196, 18, [[4, 31]]],
    8: [242, 22, [[2, 38], [2, 39]]],
    9: [292, 22, [[3, 36], [2, 37]]],
    10: [346, 26, [[4, 43], [1, 44]]]
  };
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };

  /* ---------- GF(256) ---------- */
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function gmul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  function rsGenerator(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gmul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly; // 최고차항 계수 1, 길이 degree+1
  }

  function rsEncode(data, ecLen) {
    var gen = rsGenerator(ecLen);
    var res = new Array(ecLen);
    for (var i = 0; i < ecLen; i++) res[i] = 0;
    for (var d = 0; d < data.length; d++) {
      var factor = data[d] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecLen; j++) res[j] ^= gmul(gen[j + 1], factor);
      }
    }
    return res;
  }

  /* ---------- 데이터 준비 ---------- */
  function utf8Bytes(text) {
    var out = [], i, c;
    for (i = 0; i < text.length; i++) {
      c = text.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
      else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
    }
    return out;
  }

  function pickVersion(byteLen) {
    for (var v = 1; v <= 10; v++) {
      var t = M_TABLE[v];
      var dataWords = 0;
      for (var i = 0; i < t[2].length; i++) dataWords += t[2][i][0] * t[2][i][1];
      var headerBits = 4 + (v < 10 ? 8 : 16);
      if (dataWords * 8 >= headerBits + byteLen * 8) return v;
    }
    return 0;
  }

  function buildCodewords(bytes, version) {
    var t = M_TABLE[version];
    var totalData = 0, i;
    for (i = 0; i < t[2].length; i++) totalData += t[2][i][0] * t[2][i][1];
    var bits = [];
    function push(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >> k) & 1); }
    push(4, 4);                                  // byte 모드
    push(bytes.length, version < 10 ? 8 : 16);   // 문자 수
    for (i = 0; i < bytes.length; i++) push(bytes[i], 8);
    var cap = totalData * 8;
    for (i = 0; i < 4 && bits.length < cap; i++) bits.push(0); // 종료 비트
    while (bits.length % 8 !== 0) bits.push(0);
    var words = [];
    for (i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      words.push(b);
    }
    var pads = [0xec, 0x11], p = 0;
    while (words.length < totalData) { words.push(pads[p]); p = 1 - p; }

    // 블록 나누기 + 오류정정
    var blocks = [], pos = 0;
    for (i = 0; i < t[2].length; i++) {
      for (var k = 0; k < t[2][i][0]; k++) {
        var dlen = t[2][i][1];
        var data = words.slice(pos, pos + dlen);
        pos += dlen;
        blocks.push({ data: data, ec: rsEncode(data, t[1]) });
      }
    }
    // 인터리브
    var out = [], maxLen = 0, bi;
    for (bi = 0; bi < blocks.length; bi++) maxLen = Math.max(maxLen, blocks[bi].data.length);
    for (i = 0; i < maxLen; i++) {
      for (bi = 0; bi < blocks.length; bi++) {
        if (i < blocks[bi].data.length) out.push(blocks[bi].data[i]);
      }
    }
    for (i = 0; i < t[1]; i++) {
      for (bi = 0; bi < blocks.length; bi++) out.push(blocks[bi].ec[i]);
    }
    return out;
  }

  /* ---------- 행렬 배치 ---------- */
  function makeMatrix(version) {
    var size = version * 4 + 17;
    var m = [], fn = [];
    for (var r = 0; r < size; r++) {
      m.push(new Array(size));
      fn.push(new Array(size));
      for (var c = 0; c < size; c++) { m[r][c] = 0; fn[r][c] = false; }
    }
    return { size: size, m: m, fn: fn, version: version };
  }

  function setFn(g, r, c, v) {
    if (r < 0 || c < 0 || r >= g.size || c >= g.size) return;
    g.m[r][c] = v; g.fn[r][c] = true;
  }

  function drawFinder(g, r, c) {
    for (var dr = -1; dr <= 7; dr++) {
      for (var dc = -1; dc <= 7; dc++) {
        var rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= g.size || cc >= g.size) continue;
        var dark = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(g, rr, cc, dark ? 1 : 0);
      }
    }
  }

  function drawAlignment(g, r, c) {
    for (var dr = -2; dr <= 2; dr++) {
      for (var dc = -2; dc <= 2; dc++) {
        var dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        setFn(g, r + dr, c + dc, dark ? 1 : 0);
      }
    }
  }

  function placePatterns(g) {
    var size = g.size, v = g.version, i, j;
    drawFinder(g, 0, 0); drawFinder(g, 0, size - 7); drawFinder(g, size - 7, 0);
    // 타이밍 패턴
    for (i = 8; i < size - 8; i++) {
      setFn(g, 6, i, i % 2 === 0 ? 1 : 0);
      setFn(g, i, 6, i % 2 === 0 ? 1 : 0);
    }
    // 정렬 패턴
    var centers = ALIGN[v];
    for (i = 0; i < centers.length; i++) {
      for (j = 0; j < centers.length; j++) {
        var r = centers[i], c = centers[j];
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        drawAlignment(g, r, c);
      }
    }
    // 다크 모듈 + 포맷 정보 자리
    setFn(g, size - 8, 8, 1);
    for (i = 0; i <= 8; i++) {
      if (i !== 6) { setFn(g, 8, i, 0); setFn(g, i, 8, 0); }
    }
    for (i = 0; i < 8; i++) {
      setFn(g, 8, size - 1 - i, 0);
      setFn(g, size - 1 - i, 8, 0);
    }
    // 버전 정보 (v7 이상)
    if (v >= 7) {
      var bits = versionBits(v);
      for (i = 0; i < 18; i++) {
        var bit = (bits >> i) & 1;
        var rr = Math.floor(i / 3), cc = i % 3;
        setFn(g, size - 11 + cc, rr, bit);
        setFn(g, rr, size - 11 + cc, bit);
      }
    }
  }

  function versionBits(v) {
    var d = v << 12;
    for (var i = 17; i >= 12; i--) {
      if (d & (1 << i)) d ^= (0x1f25 << (i - 12));
    }
    return (v << 12) | (d & 0xfff);
  }

  function formatBits(mask) {
    // EC 레벨 M = 00, 뒤에 3비트 마스크 번호
    var data = (0 << 3) | mask;
    var d = data << 10;
    for (var i = 14; i >= 10; i--) {
      if (d & (1 << i)) d ^= (0x537 << (i - 10));
    }
    return ((data << 10) | (d & 0x3ff)) ^ 0x5412;
  }

  function placeFormat(g, mask) {
    var bits = formatBits(mask), size = g.size, i;
    for (i = 0; i < 15; i++) {
      var bit = (bits >> i) & 1;
      // 왼쪽 위
      if (i < 6) setFn(g, 8, i, bit);
      else if (i < 8) setFn(g, 8, i + 1, bit);
      else if (i === 8) setFn(g, 7, 8, bit);
      else setFn(g, 14 - i, 8, bit);
      // 오른쪽 위 / 왼쪽 아래
      if (i < 8) setFn(g, 8, size - 1 - i, bit);
      else setFn(g, size - 15 + i, 8, bit);
    }
    setFn(g, size - 8, 8, 1);
  }

  function placeData(g, codewords) {
    var size = g.size, bitIdx = 0, total = codewords.length * 8;
    var up = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col = 5;
      for (var n = 0; n < size; n++) {
        var row = up ? size - 1 - n : n;
        for (var k = 0; k < 2; k++) {
          var c = col - k;
          if (g.fn[row][c]) continue;
          var v = 0;
          if (bitIdx < total) {
            v = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          g.m[row][c] = v;
        }
      }
      up = !up;
    }
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
    return false;
  }

  function applyMask(g, mask) {
    for (var r = 0; r < g.size; r++) {
      for (var c = 0; c < g.size; c++) {
        if (!g.fn[r][c] && maskFn(mask, r, c)) g.m[r][c] ^= 1;
      }
    }
  }

  function penalty(g) {
    var size = g.size, score = 0, r, c, i;
    // 규칙 1: 연속된 같은 색
    for (r = 0; r < size; r++) {
      var runC = 1, runR = 1;
      for (c = 1; c < size; c++) {
        if (g.m[r][c] === g.m[r][c - 1]) runC++; else { if (runC >= 5) score += 3 + (runC - 5); runC = 1; }
        if (g.m[c][r] === g.m[c - 1][r]) runR++; else { if (runR >= 5) score += 3 + (runR - 5); runR = 1; }
      }
      if (runC >= 5) score += 3 + (runC - 5);
      if (runR >= 5) score += 3 + (runR - 5);
    }
    // 규칙 2: 2x2 같은 색
    for (r = 0; r < size - 1; r++) {
      for (c = 0; c < size - 1; c++) {
        var v = g.m[r][c];
        if (v === g.m[r][c + 1] && v === g.m[r + 1][c] && v === g.m[r + 1][c + 1]) score += 3;
      }
    }
    // 규칙 3: 1:1:3:1:1 패턴
    var p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    var p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    function matches(get, start) {
      var a = true, b = true;
      for (var k = 0; k < 11; k++) {
        var val = get(start + k);
        if (val !== p1[k]) a = false;
        if (val !== p2[k]) b = false;
      }
      return a || b;
    }
    for (r = 0; r < size; r++) {
      for (c = 0; c <= size - 11; c++) {
        if (matches(function (x) { return g.m[r][x]; }, c)) score += 40;
        if (matches(function (x) { return g.m[x][r]; }, c)) score += 40;
      }
    }
    // 규칙 4: 어두운 칸 비율
    var dark = 0;
    for (r = 0; r < size; r++) for (c = 0; c < size; c++) dark += g.m[r][c];
    var pct = dark * 100 / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encode(text, forceMask) {
    var bytes = utf8Bytes(String(text));
    var version = pickVersion(bytes.length);
    if (!version) throw new Error('QR 데이터가 너무 깁니다: ' + bytes.length + '바이트');
    var codewords = buildCodewords(bytes, version);
    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      if (forceMask !== undefined && forceMask !== null && mask !== forceMask) continue;
      var g = makeMatrix(version);
      placePatterns(g);
      placeData(g, codewords);
      applyMask(g, mask);
      placeFormat(g, mask);
      var sc = penalty(g);
      if (sc < bestScore) { bestScore = sc; best = g; }
    }
    return { size: best.size, version: version, modules: best.m };
  }

  function svg(text, opts) {
    opts = opts || {};
    var mm = opts.module || 3;             // 모듈 한 칸 픽셀
    var quiet = opts.quiet === undefined ? 4 : opts.quiet;
    var q = encode(text);
    var total = (q.size + quiet * 2) * mm;
    var parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + total + '" height="' + total +
      '" viewBox="0 0 ' + total + ' ' + total + '" role="img" aria-label="문제번호 QR 코드" shape-rendering="crispEdges">'];
    parts.push('<rect width="' + total + '" height="' + total + '" fill="#fff"/>');
    for (var r = 0; r < q.size; r++) {
      for (var c = 0; c < q.size; c++) {
        if (!q.modules[r][c]) continue;
        parts.push('<rect x="' + ((c + quiet) * mm) + '" y="' + ((r + quiet) * mm) + '" width="' + mm + '" height="' + mm + '"/>');
      }
    }
    parts.push('</svg>');
    return parts.join('');
  }

  return { encode: encode, svg: svg, _tables: M_TABLE };
})();
if (typeof module !== 'undefined') module.exports = QR;

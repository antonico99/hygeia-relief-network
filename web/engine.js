"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/base64-js/index.js
  var require_base64_js = __commonJS({
    "node_modules/base64-js/index.js"(exports) {
      "use strict";
      init_buffer();
      exports.byteLength = byteLength;
      exports.toByteArray = toByteArray;
      exports.fromByteArray = fromByteArray;
      var lookup = [];
      var revLookup = [];
      var Arr = typeof Uint8Array !== "undefined" ? Uint8Array : Array;
      var code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      for (i = 0, len = code.length; i < len; ++i) {
        lookup[i] = code[i];
        revLookup[code.charCodeAt(i)] = i;
      }
      var i;
      var len;
      revLookup["-".charCodeAt(0)] = 62;
      revLookup["_".charCodeAt(0)] = 63;
      function getLens(b64) {
        var len2 = b64.length;
        if (len2 % 4 > 0) {
          throw new Error("Invalid string. Length must be a multiple of 4");
        }
        var validLen = b64.indexOf("=");
        if (validLen === -1) validLen = len2;
        var placeHoldersLen = validLen === len2 ? 0 : 4 - validLen % 4;
        return [validLen, placeHoldersLen];
      }
      function byteLength(b64) {
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function _byteLength(b64, validLen, placeHoldersLen) {
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function toByteArray(b64) {
        var tmp;
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        var arr = new Arr(_byteLength(b64, validLen, placeHoldersLen));
        var curByte = 0;
        var len2 = placeHoldersLen > 0 ? validLen - 4 : validLen;
        var i2;
        for (i2 = 0; i2 < len2; i2 += 4) {
          tmp = revLookup[b64.charCodeAt(i2)] << 18 | revLookup[b64.charCodeAt(i2 + 1)] << 12 | revLookup[b64.charCodeAt(i2 + 2)] << 6 | revLookup[b64.charCodeAt(i2 + 3)];
          arr[curByte++] = tmp >> 16 & 255;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 2) {
          tmp = revLookup[b64.charCodeAt(i2)] << 2 | revLookup[b64.charCodeAt(i2 + 1)] >> 4;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 1) {
          tmp = revLookup[b64.charCodeAt(i2)] << 10 | revLookup[b64.charCodeAt(i2 + 1)] << 4 | revLookup[b64.charCodeAt(i2 + 2)] >> 2;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        return arr;
      }
      function tripletToBase64(num) {
        return lookup[num >> 18 & 63] + lookup[num >> 12 & 63] + lookup[num >> 6 & 63] + lookup[num & 63];
      }
      function encodeChunk(uint8, start, end) {
        var tmp;
        var output = [];
        for (var i2 = start; i2 < end; i2 += 3) {
          tmp = (uint8[i2] << 16 & 16711680) + (uint8[i2 + 1] << 8 & 65280) + (uint8[i2 + 2] & 255);
          output.push(tripletToBase64(tmp));
        }
        return output.join("");
      }
      function fromByteArray(uint8) {
        var tmp;
        var len2 = uint8.length;
        var extraBytes = len2 % 3;
        var parts = [];
        var maxChunkLength = 16383;
        for (var i2 = 0, len22 = len2 - extraBytes; i2 < len22; i2 += maxChunkLength) {
          parts.push(encodeChunk(uint8, i2, i2 + maxChunkLength > len22 ? len22 : i2 + maxChunkLength));
        }
        if (extraBytes === 1) {
          tmp = uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 2] + lookup[tmp << 4 & 63] + "=="
          );
        } else if (extraBytes === 2) {
          tmp = (uint8[len2 - 2] << 8) + uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 10] + lookup[tmp >> 4 & 63] + lookup[tmp << 2 & 63] + "="
          );
        }
        return parts.join("");
      }
    }
  });

  // node_modules/ieee754/index.js
  var require_ieee754 = __commonJS({
    "node_modules/ieee754/index.js"(exports) {
      init_buffer();
      exports.read = function(buffer, offset, isLE, mLen, nBytes) {
        var e, m;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var nBits = -7;
        var i = isLE ? nBytes - 1 : 0;
        var d = isLE ? -1 : 1;
        var s = buffer[offset + i];
        i += d;
        e = s & (1 << -nBits) - 1;
        s >>= -nBits;
        nBits += eLen;
        for (; nBits > 0; e = e * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        m = e & (1 << -nBits) - 1;
        e >>= -nBits;
        nBits += mLen;
        for (; nBits > 0; m = m * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        if (e === 0) {
          e = 1 - eBias;
        } else if (e === eMax) {
          return m ? NaN : (s ? -1 : 1) * Infinity;
        } else {
          m = m + Math.pow(2, mLen);
          e = e - eBias;
        }
        return (s ? -1 : 1) * m * Math.pow(2, e - mLen);
      };
      exports.write = function(buffer, value, offset, isLE, mLen, nBytes) {
        var e, m, c;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var rt = mLen === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0;
        var i = isLE ? 0 : nBytes - 1;
        var d = isLE ? 1 : -1;
        var s = value < 0 || value === 0 && 1 / value < 0 ? 1 : 0;
        value = Math.abs(value);
        if (isNaN(value) || value === Infinity) {
          m = isNaN(value) ? 1 : 0;
          e = eMax;
        } else {
          e = Math.floor(Math.log(value) / Math.LN2);
          if (value * (c = Math.pow(2, -e)) < 1) {
            e--;
            c *= 2;
          }
          if (e + eBias >= 1) {
            value += rt / c;
          } else {
            value += rt * Math.pow(2, 1 - eBias);
          }
          if (value * c >= 2) {
            e++;
            c /= 2;
          }
          if (e + eBias >= eMax) {
            m = 0;
            e = eMax;
          } else if (e + eBias >= 1) {
            m = (value * c - 1) * Math.pow(2, mLen);
            e = e + eBias;
          } else {
            m = value * Math.pow(2, eBias - 1) * Math.pow(2, mLen);
            e = 0;
          }
        }
        for (; mLen >= 8; buffer[offset + i] = m & 255, i += d, m /= 256, mLen -= 8) {
        }
        e = e << mLen | m;
        eLen += mLen;
        for (; eLen > 0; buffer[offset + i] = e & 255, i += d, e /= 256, eLen -= 8) {
        }
        buffer[offset + i - d] |= s * 128;
      };
    }
  });

  // node_modules/buffer/index.js
  var require_buffer = __commonJS({
    "node_modules/buffer/index.js"(exports) {
      "use strict";
      init_buffer();
      var base64 = require_base64_js();
      var ieee754 = require_ieee754();
      var customInspectSymbol = typeof Symbol === "function" && typeof Symbol["for"] === "function" ? Symbol["for"]("nodejs.util.inspect.custom") : null;
      exports.Buffer = Buffer3;
      exports.SlowBuffer = SlowBuffer;
      exports.INSPECT_MAX_BYTES = 50;
      var K_MAX_LENGTH = 2147483647;
      exports.kMaxLength = K_MAX_LENGTH;
      Buffer3.TYPED_ARRAY_SUPPORT = typedArraySupport();
      if (!Buffer3.TYPED_ARRAY_SUPPORT && typeof console !== "undefined" && typeof console.error === "function") {
        console.error(
          "This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support."
        );
      }
      function typedArraySupport() {
        try {
          const arr = new Uint8Array(1);
          const proto = { foo: function() {
            return 42;
          } };
          Object.setPrototypeOf(proto, Uint8Array.prototype);
          Object.setPrototypeOf(arr, proto);
          return arr.foo() === 42;
        } catch (e) {
          return false;
        }
      }
      Object.defineProperty(Buffer3.prototype, "parent", {
        enumerable: true,
        get: function() {
          if (!Buffer3.isBuffer(this)) return void 0;
          return this.buffer;
        }
      });
      Object.defineProperty(Buffer3.prototype, "offset", {
        enumerable: true,
        get: function() {
          if (!Buffer3.isBuffer(this)) return void 0;
          return this.byteOffset;
        }
      });
      function createBuffer(length) {
        if (length > K_MAX_LENGTH) {
          throw new RangeError('The value "' + length + '" is invalid for option "size"');
        }
        const buf = new Uint8Array(length);
        Object.setPrototypeOf(buf, Buffer3.prototype);
        return buf;
      }
      function Buffer3(arg, encodingOrOffset, length) {
        if (typeof arg === "number") {
          if (typeof encodingOrOffset === "string") {
            throw new TypeError(
              'The "string" argument must be of type string. Received type number'
            );
          }
          return allocUnsafe(arg);
        }
        return from(arg, encodingOrOffset, length);
      }
      Buffer3.poolSize = 8192;
      function from(value, encodingOrOffset, length) {
        if (typeof value === "string") {
          return fromString(value, encodingOrOffset);
        }
        if (ArrayBuffer.isView(value)) {
          return fromArrayView(value);
        }
        if (value == null) {
          throw new TypeError(
            "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
          );
        }
        if (isInstance(value, ArrayBuffer) || value && isInstance(value.buffer, ArrayBuffer)) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof SharedArrayBuffer !== "undefined" && (isInstance(value, SharedArrayBuffer) || value && isInstance(value.buffer, SharedArrayBuffer))) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof value === "number") {
          throw new TypeError(
            'The "value" argument must not be of type number. Received type number'
          );
        }
        const valueOf = value.valueOf && value.valueOf();
        if (valueOf != null && valueOf !== value) {
          return Buffer3.from(valueOf, encodingOrOffset, length);
        }
        const b = fromObject(value);
        if (b) return b;
        if (typeof Symbol !== "undefined" && Symbol.toPrimitive != null && typeof value[Symbol.toPrimitive] === "function") {
          return Buffer3.from(value[Symbol.toPrimitive]("string"), encodingOrOffset, length);
        }
        throw new TypeError(
          "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
        );
      }
      Buffer3.from = function(value, encodingOrOffset, length) {
        return from(value, encodingOrOffset, length);
      };
      Object.setPrototypeOf(Buffer3.prototype, Uint8Array.prototype);
      Object.setPrototypeOf(Buffer3, Uint8Array);
      function assertSize(size) {
        if (typeof size !== "number") {
          throw new TypeError('"size" argument must be of type number');
        } else if (size < 0) {
          throw new RangeError('The value "' + size + '" is invalid for option "size"');
        }
      }
      function alloc(size, fill, encoding) {
        assertSize(size);
        if (size <= 0) {
          return createBuffer(size);
        }
        if (fill !== void 0) {
          return typeof encoding === "string" ? createBuffer(size).fill(fill, encoding) : createBuffer(size).fill(fill);
        }
        return createBuffer(size);
      }
      Buffer3.alloc = function(size, fill, encoding) {
        return alloc(size, fill, encoding);
      };
      function allocUnsafe(size) {
        assertSize(size);
        return createBuffer(size < 0 ? 0 : checked(size) | 0);
      }
      Buffer3.allocUnsafe = function(size) {
        return allocUnsafe(size);
      };
      Buffer3.allocUnsafeSlow = function(size) {
        return allocUnsafe(size);
      };
      function fromString(string, encoding) {
        if (typeof encoding !== "string" || encoding === "") {
          encoding = "utf8";
        }
        if (!Buffer3.isEncoding(encoding)) {
          throw new TypeError("Unknown encoding: " + encoding);
        }
        const length = byteLength(string, encoding) | 0;
        let buf = createBuffer(length);
        const actual = buf.write(string, encoding);
        if (actual !== length) {
          buf = buf.slice(0, actual);
        }
        return buf;
      }
      function fromArrayLike(array) {
        const length = array.length < 0 ? 0 : checked(array.length) | 0;
        const buf = createBuffer(length);
        for (let i = 0; i < length; i += 1) {
          buf[i] = array[i] & 255;
        }
        return buf;
      }
      function fromArrayView(arrayView) {
        if (isInstance(arrayView, Uint8Array)) {
          const copy = new Uint8Array(arrayView);
          return fromArrayBuffer(copy.buffer, copy.byteOffset, copy.byteLength);
        }
        return fromArrayLike(arrayView);
      }
      function fromArrayBuffer(array, byteOffset, length) {
        if (byteOffset < 0 || array.byteLength < byteOffset) {
          throw new RangeError('"offset" is outside of buffer bounds');
        }
        if (array.byteLength < byteOffset + (length || 0)) {
          throw new RangeError('"length" is outside of buffer bounds');
        }
        let buf;
        if (byteOffset === void 0 && length === void 0) {
          buf = new Uint8Array(array);
        } else if (length === void 0) {
          buf = new Uint8Array(array, byteOffset);
        } else {
          buf = new Uint8Array(array, byteOffset, length);
        }
        Object.setPrototypeOf(buf, Buffer3.prototype);
        return buf;
      }
      function fromObject(obj) {
        if (Buffer3.isBuffer(obj)) {
          const len = checked(obj.length) | 0;
          const buf = createBuffer(len);
          if (buf.length === 0) {
            return buf;
          }
          obj.copy(buf, 0, 0, len);
          return buf;
        }
        if (obj.length !== void 0) {
          if (typeof obj.length !== "number" || numberIsNaN(obj.length)) {
            return createBuffer(0);
          }
          return fromArrayLike(obj);
        }
        if (obj.type === "Buffer" && Array.isArray(obj.data)) {
          return fromArrayLike(obj.data);
        }
      }
      function checked(length) {
        if (length >= K_MAX_LENGTH) {
          throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + K_MAX_LENGTH.toString(16) + " bytes");
        }
        return length | 0;
      }
      function SlowBuffer(length) {
        if (+length != length) {
          length = 0;
        }
        return Buffer3.alloc(+length);
      }
      Buffer3.isBuffer = function isBuffer(b) {
        return b != null && b._isBuffer === true && b !== Buffer3.prototype;
      };
      Buffer3.compare = function compare(a, b) {
        if (isInstance(a, Uint8Array)) a = Buffer3.from(a, a.offset, a.byteLength);
        if (isInstance(b, Uint8Array)) b = Buffer3.from(b, b.offset, b.byteLength);
        if (!Buffer3.isBuffer(a) || !Buffer3.isBuffer(b)) {
          throw new TypeError(
            'The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array'
          );
        }
        if (a === b) return 0;
        let x = a.length;
        let y = b.length;
        for (let i = 0, len = Math.min(x, y); i < len; ++i) {
          if (a[i] !== b[i]) {
            x = a[i];
            y = b[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      Buffer3.isEncoding = function isEncoding(encoding) {
        switch (String(encoding).toLowerCase()) {
          case "hex":
          case "utf8":
          case "utf-8":
          case "ascii":
          case "latin1":
          case "binary":
          case "base64":
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return true;
          default:
            return false;
        }
      };
      Buffer3.concat = function concat(list, length) {
        if (!Array.isArray(list)) {
          throw new TypeError('"list" argument must be an Array of Buffers');
        }
        if (list.length === 0) {
          return Buffer3.alloc(0);
        }
        let i;
        if (length === void 0) {
          length = 0;
          for (i = 0; i < list.length; ++i) {
            length += list[i].length;
          }
        }
        const buffer = Buffer3.allocUnsafe(length);
        let pos = 0;
        for (i = 0; i < list.length; ++i) {
          let buf = list[i];
          if (isInstance(buf, Uint8Array)) {
            if (pos + buf.length > buffer.length) {
              if (!Buffer3.isBuffer(buf)) buf = Buffer3.from(buf);
              buf.copy(buffer, pos);
            } else {
              Uint8Array.prototype.set.call(
                buffer,
                buf,
                pos
              );
            }
          } else if (!Buffer3.isBuffer(buf)) {
            throw new TypeError('"list" argument must be an Array of Buffers');
          } else {
            buf.copy(buffer, pos);
          }
          pos += buf.length;
        }
        return buffer;
      };
      function byteLength(string, encoding) {
        if (Buffer3.isBuffer(string)) {
          return string.length;
        }
        if (ArrayBuffer.isView(string) || isInstance(string, ArrayBuffer)) {
          return string.byteLength;
        }
        if (typeof string !== "string") {
          throw new TypeError(
            'The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof string
          );
        }
        const len = string.length;
        const mustMatch = arguments.length > 2 && arguments[2] === true;
        if (!mustMatch && len === 0) return 0;
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "ascii":
            case "latin1":
            case "binary":
              return len;
            case "utf8":
            case "utf-8":
              return utf8ToBytes(string).length;
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return len * 2;
            case "hex":
              return len >>> 1;
            case "base64":
              return base64ToBytes(string).length;
            default:
              if (loweredCase) {
                return mustMatch ? -1 : utf8ToBytes(string).length;
              }
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer3.byteLength = byteLength;
      function slowToString(encoding, start, end) {
        let loweredCase = false;
        if (start === void 0 || start < 0) {
          start = 0;
        }
        if (start > this.length) {
          return "";
        }
        if (end === void 0 || end > this.length) {
          end = this.length;
        }
        if (end <= 0) {
          return "";
        }
        end >>>= 0;
        start >>>= 0;
        if (end <= start) {
          return "";
        }
        if (!encoding) encoding = "utf8";
        while (true) {
          switch (encoding) {
            case "hex":
              return hexSlice(this, start, end);
            case "utf8":
            case "utf-8":
              return utf8Slice(this, start, end);
            case "ascii":
              return asciiSlice(this, start, end);
            case "latin1":
            case "binary":
              return latin1Slice(this, start, end);
            case "base64":
              return base64Slice(this, start, end);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return utf16leSlice(this, start, end);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = (encoding + "").toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer3.prototype._isBuffer = true;
      function swap(b, n, m) {
        const i = b[n];
        b[n] = b[m];
        b[m] = i;
      }
      Buffer3.prototype.swap16 = function swap16() {
        const len = this.length;
        if (len % 2 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 16-bits");
        }
        for (let i = 0; i < len; i += 2) {
          swap(this, i, i + 1);
        }
        return this;
      };
      Buffer3.prototype.swap32 = function swap32() {
        const len = this.length;
        if (len % 4 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 32-bits");
        }
        for (let i = 0; i < len; i += 4) {
          swap(this, i, i + 3);
          swap(this, i + 1, i + 2);
        }
        return this;
      };
      Buffer3.prototype.swap64 = function swap64() {
        const len = this.length;
        if (len % 8 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 64-bits");
        }
        for (let i = 0; i < len; i += 8) {
          swap(this, i, i + 7);
          swap(this, i + 1, i + 6);
          swap(this, i + 2, i + 5);
          swap(this, i + 3, i + 4);
        }
        return this;
      };
      Buffer3.prototype.toString = function toString() {
        const length = this.length;
        if (length === 0) return "";
        if (arguments.length === 0) return utf8Slice(this, 0, length);
        return slowToString.apply(this, arguments);
      };
      Buffer3.prototype.toLocaleString = Buffer3.prototype.toString;
      Buffer3.prototype.equals = function equals(b) {
        if (!Buffer3.isBuffer(b)) throw new TypeError("Argument must be a Buffer");
        if (this === b) return true;
        return Buffer3.compare(this, b) === 0;
      };
      Buffer3.prototype.inspect = function inspect() {
        let str = "";
        const max = exports.INSPECT_MAX_BYTES;
        str = this.toString("hex", 0, max).replace(/(.{2})/g, "$1 ").trim();
        if (this.length > max) str += " ... ";
        return "<Buffer " + str + ">";
      };
      if (customInspectSymbol) {
        Buffer3.prototype[customInspectSymbol] = Buffer3.prototype.inspect;
      }
      Buffer3.prototype.compare = function compare(target, start, end, thisStart, thisEnd) {
        if (isInstance(target, Uint8Array)) {
          target = Buffer3.from(target, target.offset, target.byteLength);
        }
        if (!Buffer3.isBuffer(target)) {
          throw new TypeError(
            'The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof target
          );
        }
        if (start === void 0) {
          start = 0;
        }
        if (end === void 0) {
          end = target ? target.length : 0;
        }
        if (thisStart === void 0) {
          thisStart = 0;
        }
        if (thisEnd === void 0) {
          thisEnd = this.length;
        }
        if (start < 0 || end > target.length || thisStart < 0 || thisEnd > this.length) {
          throw new RangeError("out of range index");
        }
        if (thisStart >= thisEnd && start >= end) {
          return 0;
        }
        if (thisStart >= thisEnd) {
          return -1;
        }
        if (start >= end) {
          return 1;
        }
        start >>>= 0;
        end >>>= 0;
        thisStart >>>= 0;
        thisEnd >>>= 0;
        if (this === target) return 0;
        let x = thisEnd - thisStart;
        let y = end - start;
        const len = Math.min(x, y);
        const thisCopy = this.slice(thisStart, thisEnd);
        const targetCopy = target.slice(start, end);
        for (let i = 0; i < len; ++i) {
          if (thisCopy[i] !== targetCopy[i]) {
            x = thisCopy[i];
            y = targetCopy[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      function bidirectionalIndexOf(buffer, val, byteOffset, encoding, dir) {
        if (buffer.length === 0) return -1;
        if (typeof byteOffset === "string") {
          encoding = byteOffset;
          byteOffset = 0;
        } else if (byteOffset > 2147483647) {
          byteOffset = 2147483647;
        } else if (byteOffset < -2147483648) {
          byteOffset = -2147483648;
        }
        byteOffset = +byteOffset;
        if (numberIsNaN(byteOffset)) {
          byteOffset = dir ? 0 : buffer.length - 1;
        }
        if (byteOffset < 0) byteOffset = buffer.length + byteOffset;
        if (byteOffset >= buffer.length) {
          if (dir) return -1;
          else byteOffset = buffer.length - 1;
        } else if (byteOffset < 0) {
          if (dir) byteOffset = 0;
          else return -1;
        }
        if (typeof val === "string") {
          val = Buffer3.from(val, encoding);
        }
        if (Buffer3.isBuffer(val)) {
          if (val.length === 0) {
            return -1;
          }
          return arrayIndexOf(buffer, val, byteOffset, encoding, dir);
        } else if (typeof val === "number") {
          val = val & 255;
          if (typeof Uint8Array.prototype.indexOf === "function") {
            if (dir) {
              return Uint8Array.prototype.indexOf.call(buffer, val, byteOffset);
            } else {
              return Uint8Array.prototype.lastIndexOf.call(buffer, val, byteOffset);
            }
          }
          return arrayIndexOf(buffer, [val], byteOffset, encoding, dir);
        }
        throw new TypeError("val must be string, number or Buffer");
      }
      function arrayIndexOf(arr, val, byteOffset, encoding, dir) {
        let indexSize = 1;
        let arrLength = arr.length;
        let valLength = val.length;
        if (encoding !== void 0) {
          encoding = String(encoding).toLowerCase();
          if (encoding === "ucs2" || encoding === "ucs-2" || encoding === "utf16le" || encoding === "utf-16le") {
            if (arr.length < 2 || val.length < 2) {
              return -1;
            }
            indexSize = 2;
            arrLength /= 2;
            valLength /= 2;
            byteOffset /= 2;
          }
        }
        function read(buf, i2) {
          if (indexSize === 1) {
            return buf[i2];
          } else {
            return buf.readUInt16BE(i2 * indexSize);
          }
        }
        let i;
        if (dir) {
          let foundIndex = -1;
          for (i = byteOffset; i < arrLength; i++) {
            if (read(arr, i) === read(val, foundIndex === -1 ? 0 : i - foundIndex)) {
              if (foundIndex === -1) foundIndex = i;
              if (i - foundIndex + 1 === valLength) return foundIndex * indexSize;
            } else {
              if (foundIndex !== -1) i -= i - foundIndex;
              foundIndex = -1;
            }
          }
        } else {
          if (byteOffset + valLength > arrLength) byteOffset = arrLength - valLength;
          for (i = byteOffset; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < valLength; j++) {
              if (read(arr, i + j) !== read(val, j)) {
                found = false;
                break;
              }
            }
            if (found) return i;
          }
        }
        return -1;
      }
      Buffer3.prototype.includes = function includes(val, byteOffset, encoding) {
        return this.indexOf(val, byteOffset, encoding) !== -1;
      };
      Buffer3.prototype.indexOf = function indexOf(val, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val, byteOffset, encoding, true);
      };
      Buffer3.prototype.lastIndexOf = function lastIndexOf(val, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val, byteOffset, encoding, false);
      };
      function hexWrite(buf, string, offset, length) {
        offset = Number(offset) || 0;
        const remaining = buf.length - offset;
        if (!length) {
          length = remaining;
        } else {
          length = Number(length);
          if (length > remaining) {
            length = remaining;
          }
        }
        const strLen = string.length;
        if (length > strLen / 2) {
          length = strLen / 2;
        }
        let i;
        for (i = 0; i < length; ++i) {
          const parsed = parseInt(string.substr(i * 2, 2), 16);
          if (numberIsNaN(parsed)) return i;
          buf[offset + i] = parsed;
        }
        return i;
      }
      function utf8Write(buf, string, offset, length) {
        return blitBuffer(utf8ToBytes(string, buf.length - offset), buf, offset, length);
      }
      function asciiWrite(buf, string, offset, length) {
        return blitBuffer(asciiToBytes(string), buf, offset, length);
      }
      function base64Write(buf, string, offset, length) {
        return blitBuffer(base64ToBytes(string), buf, offset, length);
      }
      function ucs2Write(buf, string, offset, length) {
        return blitBuffer(utf16leToBytes(string, buf.length - offset), buf, offset, length);
      }
      Buffer3.prototype.write = function write(string, offset, length, encoding) {
        if (offset === void 0) {
          encoding = "utf8";
          length = this.length;
          offset = 0;
        } else if (length === void 0 && typeof offset === "string") {
          encoding = offset;
          length = this.length;
          offset = 0;
        } else if (isFinite(offset)) {
          offset = offset >>> 0;
          if (isFinite(length)) {
            length = length >>> 0;
            if (encoding === void 0) encoding = "utf8";
          } else {
            encoding = length;
            length = void 0;
          }
        } else {
          throw new Error(
            "Buffer.write(string, encoding, offset[, length]) is no longer supported"
          );
        }
        const remaining = this.length - offset;
        if (length === void 0 || length > remaining) length = remaining;
        if (string.length > 0 && (length < 0 || offset < 0) || offset > this.length) {
          throw new RangeError("Attempt to write outside buffer bounds");
        }
        if (!encoding) encoding = "utf8";
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "hex":
              return hexWrite(this, string, offset, length);
            case "utf8":
            case "utf-8":
              return utf8Write(this, string, offset, length);
            case "ascii":
            case "latin1":
            case "binary":
              return asciiWrite(this, string, offset, length);
            case "base64":
              return base64Write(this, string, offset, length);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return ucs2Write(this, string, offset, length);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      };
      Buffer3.prototype.toJSON = function toJSON() {
        return {
          type: "Buffer",
          data: Array.prototype.slice.call(this._arr || this, 0)
        };
      };
      function base64Slice(buf, start, end) {
        if (start === 0 && end === buf.length) {
          return base64.fromByteArray(buf);
        } else {
          return base64.fromByteArray(buf.slice(start, end));
        }
      }
      function utf8Slice(buf, start, end) {
        end = Math.min(buf.length, end);
        const res = [];
        let i = start;
        while (i < end) {
          const firstByte = buf[i];
          let codePoint = null;
          let bytesPerSequence = firstByte > 239 ? 4 : firstByte > 223 ? 3 : firstByte > 191 ? 2 : 1;
          if (i + bytesPerSequence <= end) {
            let secondByte, thirdByte, fourthByte, tempCodePoint;
            switch (bytesPerSequence) {
              case 1:
                if (firstByte < 128) {
                  codePoint = firstByte;
                }
                break;
              case 2:
                secondByte = buf[i + 1];
                if ((secondByte & 192) === 128) {
                  tempCodePoint = (firstByte & 31) << 6 | secondByte & 63;
                  if (tempCodePoint > 127) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 3:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 12 | (secondByte & 63) << 6 | thirdByte & 63;
                  if (tempCodePoint > 2047 && (tempCodePoint < 55296 || tempCodePoint > 57343)) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 4:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                fourthByte = buf[i + 3];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128 && (fourthByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 18 | (secondByte & 63) << 12 | (thirdByte & 63) << 6 | fourthByte & 63;
                  if (tempCodePoint > 65535 && tempCodePoint < 1114112) {
                    codePoint = tempCodePoint;
                  }
                }
            }
          }
          if (codePoint === null) {
            codePoint = 65533;
            bytesPerSequence = 1;
          } else if (codePoint > 65535) {
            codePoint -= 65536;
            res.push(codePoint >>> 10 & 1023 | 55296);
            codePoint = 56320 | codePoint & 1023;
          }
          res.push(codePoint);
          i += bytesPerSequence;
        }
        return decodeCodePointsArray(res);
      }
      var MAX_ARGUMENTS_LENGTH = 4096;
      function decodeCodePointsArray(codePoints) {
        const len = codePoints.length;
        if (len <= MAX_ARGUMENTS_LENGTH) {
          return String.fromCharCode.apply(String, codePoints);
        }
        let res = "";
        let i = 0;
        while (i < len) {
          res += String.fromCharCode.apply(
            String,
            codePoints.slice(i, i += MAX_ARGUMENTS_LENGTH)
          );
        }
        return res;
      }
      function asciiSlice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i] & 127);
        }
        return ret;
      }
      function latin1Slice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i]);
        }
        return ret;
      }
      function hexSlice(buf, start, end) {
        const len = buf.length;
        if (!start || start < 0) start = 0;
        if (!end || end < 0 || end > len) end = len;
        let out = "";
        for (let i = start; i < end; ++i) {
          out += hexSliceLookupTable[buf[i]];
        }
        return out;
      }
      function utf16leSlice(buf, start, end) {
        const bytes = buf.slice(start, end);
        let res = "";
        for (let i = 0; i < bytes.length - 1; i += 2) {
          res += String.fromCharCode(bytes[i] + bytes[i + 1] * 256);
        }
        return res;
      }
      Buffer3.prototype.slice = function slice(start, end) {
        const len = this.length;
        start = ~~start;
        end = end === void 0 ? len : ~~end;
        if (start < 0) {
          start += len;
          if (start < 0) start = 0;
        } else if (start > len) {
          start = len;
        }
        if (end < 0) {
          end += len;
          if (end < 0) end = 0;
        } else if (end > len) {
          end = len;
        }
        if (end < start) end = start;
        const newBuf = this.subarray(start, end);
        Object.setPrototypeOf(newBuf, Buffer3.prototype);
        return newBuf;
      };
      function checkOffset(offset, ext, length) {
        if (offset % 1 !== 0 || offset < 0) throw new RangeError("offset is not uint");
        if (offset + ext > length) throw new RangeError("Trying to access beyond buffer length");
      }
      Buffer3.prototype.readUintLE = Buffer3.prototype.readUIntLE = function readUIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val += this[offset + i] * mul;
        }
        return val;
      };
      Buffer3.prototype.readUintBE = Buffer3.prototype.readUIntBE = function readUIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          checkOffset(offset, byteLength2, this.length);
        }
        let val = this[offset + --byteLength2];
        let mul = 1;
        while (byteLength2 > 0 && (mul *= 256)) {
          val += this[offset + --byteLength2] * mul;
        }
        return val;
      };
      Buffer3.prototype.readUint8 = Buffer3.prototype.readUInt8 = function readUInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        return this[offset];
      };
      Buffer3.prototype.readUint16LE = Buffer3.prototype.readUInt16LE = function readUInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] | this[offset + 1] << 8;
      };
      Buffer3.prototype.readUint16BE = Buffer3.prototype.readUInt16BE = function readUInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] << 8 | this[offset + 1];
      };
      Buffer3.prototype.readUint32LE = Buffer3.prototype.readUInt32LE = function readUInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return (this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16) + this[offset + 3] * 16777216;
      };
      Buffer3.prototype.readUint32BE = Buffer3.prototype.readUInt32BE = function readUInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] * 16777216 + (this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3]);
      };
      Buffer3.prototype.readBigUInt64LE = defineBigIntMethod(function readBigUInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const lo = first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24;
        const hi = this[++offset] + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + last * 2 ** 24;
        return BigInt(lo) + (BigInt(hi) << BigInt(32));
      });
      Buffer3.prototype.readBigUInt64BE = defineBigIntMethod(function readBigUInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const hi = first * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        const lo = this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last;
        return (BigInt(hi) << BigInt(32)) + BigInt(lo);
      });
      Buffer3.prototype.readIntLE = function readIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val += this[offset + i] * mul;
        }
        mul *= 128;
        if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
        return val;
      };
      Buffer3.prototype.readIntBE = function readIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let i = byteLength2;
        let mul = 1;
        let val = this[offset + --i];
        while (i > 0 && (mul *= 256)) {
          val += this[offset + --i] * mul;
        }
        mul *= 128;
        if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
        return val;
      };
      Buffer3.prototype.readInt8 = function readInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        if (!(this[offset] & 128)) return this[offset];
        return (255 - this[offset] + 1) * -1;
      };
      Buffer3.prototype.readInt16LE = function readInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val = this[offset] | this[offset + 1] << 8;
        return val & 32768 ? val | 4294901760 : val;
      };
      Buffer3.prototype.readInt16BE = function readInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val = this[offset + 1] | this[offset] << 8;
        return val & 32768 ? val | 4294901760 : val;
      };
      Buffer3.prototype.readInt32LE = function readInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16 | this[offset + 3] << 24;
      };
      Buffer3.prototype.readInt32BE = function readInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] << 24 | this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3];
      };
      Buffer3.prototype.readBigInt64LE = defineBigIntMethod(function readBigInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val = this[offset + 4] + this[offset + 5] * 2 ** 8 + this[offset + 6] * 2 ** 16 + (last << 24);
        return (BigInt(val) << BigInt(32)) + BigInt(first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24);
      });
      Buffer3.prototype.readBigInt64BE = defineBigIntMethod(function readBigInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val = (first << 24) + // Overflow
        this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        return (BigInt(val) << BigInt(32)) + BigInt(this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last);
      });
      Buffer3.prototype.readFloatLE = function readFloatLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, true, 23, 4);
      };
      Buffer3.prototype.readFloatBE = function readFloatBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, false, 23, 4);
      };
      Buffer3.prototype.readDoubleLE = function readDoubleLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, true, 52, 8);
      };
      Buffer3.prototype.readDoubleBE = function readDoubleBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, false, 52, 8);
      };
      function checkInt(buf, value, offset, ext, max, min) {
        if (!Buffer3.isBuffer(buf)) throw new TypeError('"buffer" argument must be a Buffer instance');
        if (value > max || value < min) throw new RangeError('"value" argument is out of bounds');
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
      }
      Buffer3.prototype.writeUintLE = Buffer3.prototype.writeUIntLE = function writeUIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let mul = 1;
        let i = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeUintBE = Buffer3.prototype.writeUIntBE = function writeUIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeUint8 = Buffer3.prototype.writeUInt8 = function writeUInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 255, 0);
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer3.prototype.writeUint16LE = Buffer3.prototype.writeUInt16LE = function writeUInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer3.prototype.writeUint16BE = Buffer3.prototype.writeUInt16BE = function writeUInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer3.prototype.writeUint32LE = Buffer3.prototype.writeUInt32LE = function writeUInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset + 3] = value >>> 24;
        this[offset + 2] = value >>> 16;
        this[offset + 1] = value >>> 8;
        this[offset] = value & 255;
        return offset + 4;
      };
      Buffer3.prototype.writeUint32BE = Buffer3.prototype.writeUInt32BE = function writeUInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      function wrtBigUInt64LE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        return offset;
      }
      function wrtBigUInt64BE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset + 7] = lo;
        lo = lo >> 8;
        buf[offset + 6] = lo;
        lo = lo >> 8;
        buf[offset + 5] = lo;
        lo = lo >> 8;
        buf[offset + 4] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset + 3] = hi;
        hi = hi >> 8;
        buf[offset + 2] = hi;
        hi = hi >> 8;
        buf[offset + 1] = hi;
        hi = hi >> 8;
        buf[offset] = hi;
        return offset + 8;
      }
      Buffer3.prototype.writeBigUInt64LE = defineBigIntMethod(function writeBigUInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer3.prototype.writeBigUInt64BE = defineBigIntMethod(function writeBigUInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer3.prototype.writeIntLE = function writeIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = 0;
        let mul = 1;
        let sub = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i - 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeIntBE = function writeIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        let sub = 0;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i + 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeInt8 = function writeInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 127, -128);
        if (value < 0) value = 255 + value + 1;
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer3.prototype.writeInt16LE = function writeInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer3.prototype.writeInt16BE = function writeInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer3.prototype.writeInt32LE = function writeInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        this[offset + 2] = value >>> 16;
        this[offset + 3] = value >>> 24;
        return offset + 4;
      };
      Buffer3.prototype.writeInt32BE = function writeInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        if (value < 0) value = 4294967295 + value + 1;
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      Buffer3.prototype.writeBigInt64LE = defineBigIntMethod(function writeBigInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      Buffer3.prototype.writeBigInt64BE = defineBigIntMethod(function writeBigInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      function checkIEEE754(buf, value, offset, ext, max, min) {
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
        if (offset < 0) throw new RangeError("Index out of range");
      }
      function writeFloat(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 4, 34028234663852886e22, -34028234663852886e22);
        }
        ieee754.write(buf, value, offset, littleEndian, 23, 4);
        return offset + 4;
      }
      Buffer3.prototype.writeFloatLE = function writeFloatLE(value, offset, noAssert) {
        return writeFloat(this, value, offset, true, noAssert);
      };
      Buffer3.prototype.writeFloatBE = function writeFloatBE(value, offset, noAssert) {
        return writeFloat(this, value, offset, false, noAssert);
      };
      function writeDouble(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 8, 17976931348623157e292, -17976931348623157e292);
        }
        ieee754.write(buf, value, offset, littleEndian, 52, 8);
        return offset + 8;
      }
      Buffer3.prototype.writeDoubleLE = function writeDoubleLE(value, offset, noAssert) {
        return writeDouble(this, value, offset, true, noAssert);
      };
      Buffer3.prototype.writeDoubleBE = function writeDoubleBE(value, offset, noAssert) {
        return writeDouble(this, value, offset, false, noAssert);
      };
      Buffer3.prototype.copy = function copy(target, targetStart, start, end) {
        if (!Buffer3.isBuffer(target)) throw new TypeError("argument should be a Buffer");
        if (!start) start = 0;
        if (!end && end !== 0) end = this.length;
        if (targetStart >= target.length) targetStart = target.length;
        if (!targetStart) targetStart = 0;
        if (end > 0 && end < start) end = start;
        if (end === start) return 0;
        if (target.length === 0 || this.length === 0) return 0;
        if (targetStart < 0) {
          throw new RangeError("targetStart out of bounds");
        }
        if (start < 0 || start >= this.length) throw new RangeError("Index out of range");
        if (end < 0) throw new RangeError("sourceEnd out of bounds");
        if (end > this.length) end = this.length;
        if (target.length - targetStart < end - start) {
          end = target.length - targetStart + start;
        }
        const len = end - start;
        if (this === target && typeof Uint8Array.prototype.copyWithin === "function") {
          this.copyWithin(targetStart, start, end);
        } else {
          Uint8Array.prototype.set.call(
            target,
            this.subarray(start, end),
            targetStart
          );
        }
        return len;
      };
      Buffer3.prototype.fill = function fill(val, start, end, encoding) {
        if (typeof val === "string") {
          if (typeof start === "string") {
            encoding = start;
            start = 0;
            end = this.length;
          } else if (typeof end === "string") {
            encoding = end;
            end = this.length;
          }
          if (encoding !== void 0 && typeof encoding !== "string") {
            throw new TypeError("encoding must be a string");
          }
          if (typeof encoding === "string" && !Buffer3.isEncoding(encoding)) {
            throw new TypeError("Unknown encoding: " + encoding);
          }
          if (val.length === 1) {
            const code = val.charCodeAt(0);
            if (encoding === "utf8" && code < 128 || encoding === "latin1") {
              val = code;
            }
          }
        } else if (typeof val === "number") {
          val = val & 255;
        } else if (typeof val === "boolean") {
          val = Number(val);
        }
        if (start < 0 || this.length < start || this.length < end) {
          throw new RangeError("Out of range index");
        }
        if (end <= start) {
          return this;
        }
        start = start >>> 0;
        end = end === void 0 ? this.length : end >>> 0;
        if (!val) val = 0;
        let i;
        if (typeof val === "number") {
          for (i = start; i < end; ++i) {
            this[i] = val;
          }
        } else {
          const bytes = Buffer3.isBuffer(val) ? val : Buffer3.from(val, encoding);
          const len = bytes.length;
          if (len === 0) {
            throw new TypeError('The value "' + val + '" is invalid for argument "value"');
          }
          for (i = 0; i < end - start; ++i) {
            this[i + start] = bytes[i % len];
          }
        }
        return this;
      };
      var errors = {};
      function E(sym, getMessage, Base) {
        errors[sym] = class NodeError extends Base {
          constructor() {
            super();
            Object.defineProperty(this, "message", {
              value: getMessage.apply(this, arguments),
              writable: true,
              configurable: true
            });
            this.name = `${this.name} [${sym}]`;
            this.stack;
            delete this.name;
          }
          get code() {
            return sym;
          }
          set code(value) {
            Object.defineProperty(this, "code", {
              configurable: true,
              enumerable: true,
              value,
              writable: true
            });
          }
          toString() {
            return `${this.name} [${sym}]: ${this.message}`;
          }
        };
      }
      E(
        "ERR_BUFFER_OUT_OF_BOUNDS",
        function(name) {
          if (name) {
            return `${name} is outside of buffer bounds`;
          }
          return "Attempt to access memory outside buffer bounds";
        },
        RangeError
      );
      E(
        "ERR_INVALID_ARG_TYPE",
        function(name, actual) {
          return `The "${name}" argument must be of type number. Received type ${typeof actual}`;
        },
        TypeError
      );
      E(
        "ERR_OUT_OF_RANGE",
        function(str, range, input) {
          let msg = `The value of "${str}" is out of range.`;
          let received = input;
          if (Number.isInteger(input) && Math.abs(input) > 2 ** 32) {
            received = addNumericalSeparator(String(input));
          } else if (typeof input === "bigint") {
            received = String(input);
            if (input > BigInt(2) ** BigInt(32) || input < -(BigInt(2) ** BigInt(32))) {
              received = addNumericalSeparator(received);
            }
            received += "n";
          }
          msg += ` It must be ${range}. Received ${received}`;
          return msg;
        },
        RangeError
      );
      function addNumericalSeparator(val) {
        let res = "";
        let i = val.length;
        const start = val[0] === "-" ? 1 : 0;
        for (; i >= start + 4; i -= 3) {
          res = `_${val.slice(i - 3, i)}${res}`;
        }
        return `${val.slice(0, i)}${res}`;
      }
      function checkBounds(buf, offset, byteLength2) {
        validateNumber(offset, "offset");
        if (buf[offset] === void 0 || buf[offset + byteLength2] === void 0) {
          boundsError(offset, buf.length - (byteLength2 + 1));
        }
      }
      function checkIntBI(value, min, max, buf, offset, byteLength2) {
        if (value > max || value < min) {
          const n = typeof min === "bigint" ? "n" : "";
          let range;
          if (byteLength2 > 3) {
            if (min === 0 || min === BigInt(0)) {
              range = `>= 0${n} and < 2${n} ** ${(byteLength2 + 1) * 8}${n}`;
            } else {
              range = `>= -(2${n} ** ${(byteLength2 + 1) * 8 - 1}${n}) and < 2 ** ${(byteLength2 + 1) * 8 - 1}${n}`;
            }
          } else {
            range = `>= ${min}${n} and <= ${max}${n}`;
          }
          throw new errors.ERR_OUT_OF_RANGE("value", range, value);
        }
        checkBounds(buf, offset, byteLength2);
      }
      function validateNumber(value, name) {
        if (typeof value !== "number") {
          throw new errors.ERR_INVALID_ARG_TYPE(name, "number", value);
        }
      }
      function boundsError(value, length, type) {
        if (Math.floor(value) !== value) {
          validateNumber(value, type);
          throw new errors.ERR_OUT_OF_RANGE(type || "offset", "an integer", value);
        }
        if (length < 0) {
          throw new errors.ERR_BUFFER_OUT_OF_BOUNDS();
        }
        throw new errors.ERR_OUT_OF_RANGE(
          type || "offset",
          `>= ${type ? 1 : 0} and <= ${length}`,
          value
        );
      }
      var INVALID_BASE64_RE = /[^+/0-9A-Za-z-_]/g;
      function base64clean(str) {
        str = str.split("=")[0];
        str = str.trim().replace(INVALID_BASE64_RE, "");
        if (str.length < 2) return "";
        while (str.length % 4 !== 0) {
          str = str + "=";
        }
        return str;
      }
      function utf8ToBytes(string, units) {
        units = units || Infinity;
        let codePoint;
        const length = string.length;
        let leadSurrogate = null;
        const bytes = [];
        for (let i = 0; i < length; ++i) {
          codePoint = string.charCodeAt(i);
          if (codePoint > 55295 && codePoint < 57344) {
            if (!leadSurrogate) {
              if (codePoint > 56319) {
                if ((units -= 3) > -1) bytes.push(239, 191, 189);
                continue;
              } else if (i + 1 === length) {
                if ((units -= 3) > -1) bytes.push(239, 191, 189);
                continue;
              }
              leadSurrogate = codePoint;
              continue;
            }
            if (codePoint < 56320) {
              if ((units -= 3) > -1) bytes.push(239, 191, 189);
              leadSurrogate = codePoint;
              continue;
            }
            codePoint = (leadSurrogate - 55296 << 10 | codePoint - 56320) + 65536;
          } else if (leadSurrogate) {
            if ((units -= 3) > -1) bytes.push(239, 191, 189);
          }
          leadSurrogate = null;
          if (codePoint < 128) {
            if ((units -= 1) < 0) break;
            bytes.push(codePoint);
          } else if (codePoint < 2048) {
            if ((units -= 2) < 0) break;
            bytes.push(
              codePoint >> 6 | 192,
              codePoint & 63 | 128
            );
          } else if (codePoint < 65536) {
            if ((units -= 3) < 0) break;
            bytes.push(
              codePoint >> 12 | 224,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else if (codePoint < 1114112) {
            if ((units -= 4) < 0) break;
            bytes.push(
              codePoint >> 18 | 240,
              codePoint >> 12 & 63 | 128,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else {
            throw new Error("Invalid code point");
          }
        }
        return bytes;
      }
      function asciiToBytes(str) {
        const byteArray = [];
        for (let i = 0; i < str.length; ++i) {
          byteArray.push(str.charCodeAt(i) & 255);
        }
        return byteArray;
      }
      function utf16leToBytes(str, units) {
        let c, hi, lo;
        const byteArray = [];
        for (let i = 0; i < str.length; ++i) {
          if ((units -= 2) < 0) break;
          c = str.charCodeAt(i);
          hi = c >> 8;
          lo = c % 256;
          byteArray.push(lo);
          byteArray.push(hi);
        }
        return byteArray;
      }
      function base64ToBytes(str) {
        return base64.toByteArray(base64clean(str));
      }
      function blitBuffer(src, dst, offset, length) {
        let i;
        for (i = 0; i < length; ++i) {
          if (i + offset >= dst.length || i >= src.length) break;
          dst[i + offset] = src[i];
        }
        return i;
      }
      function isInstance(obj, type) {
        return obj instanceof type || obj != null && obj.constructor != null && obj.constructor.name != null && obj.constructor.name === type.name;
      }
      function numberIsNaN(obj) {
        return obj !== obj;
      }
      var hexSliceLookupTable = (function() {
        const alphabet = "0123456789abcdef";
        const table = new Array(256);
        for (let i = 0; i < 16; ++i) {
          const i16 = i * 16;
          for (let j = 0; j < 16; ++j) {
            table[i16 + j] = alphabet[i] + alphabet[j];
          }
        }
        return table;
      })();
      function defineBigIntMethod(fn) {
        return typeof BigInt === "undefined" ? BufferBigIntNotDefined : fn;
      }
      function BufferBigIntNotDefined() {
        throw new Error("BigInt not supported");
      }
    }
  });

  // web/src/buffer.mjs
  var import_buffer;
  var init_buffer = __esm({
    "web/src/buffer.mjs"() {
      import_buffer = __toESM(require_buffer(), 1);
    }
  });

  // simulator/sha256.js
  var require_sha256 = __commonJS({
    "simulator/sha256.js"(exports, module) {
      "use strict";
      init_buffer();
      var K = new Uint32Array(64);
      var H0 = new Uint32Array(8);
      (function init() {
        let n = 2;
        let i = 0;
        const frac = (x) => (x - Math.floor(x)) * 4294967296 | 0;
        while (i < 64) {
          let prime = true;
          for (let f = 2; f * f <= n; f++) if (n % f === 0) {
            prime = false;
            break;
          }
          if (prime) {
            if (i < 8) H0[i] = frac(Math.sqrt(n));
            K[i++] = frac(Math.cbrt(n));
          }
          n++;
        }
      })();
      function sha256(input) {
        const m = typeof input === "string" ? new TextEncoder().encode(input) : input;
        const len = (m.length + 8 >> 6) + 1 << 6;
        const b = new Uint8Array(len);
        b.set(m);
        b[m.length] = 128;
        const dv = new DataView(b.buffer);
        dv.setUint32(len - 8, Math.floor(m.length / 536870912));
        dv.setUint32(len - 4, m.length << 3);
        const h = H0.slice();
        const w = new Uint32Array(64);
        const r = (x, n) => x >>> n | x << 32 - n;
        for (let o = 0; o < len; o += 64) {
          for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
          for (let i = 16; i < 64; i++) {
            const a2 = w[i - 15];
            const c2 = w[i - 2];
            w[i] = w[i - 16] + (r(a2, 7) ^ r(a2, 18) ^ a2 >>> 3) + w[i - 7] + (r(c2, 17) ^ r(c2, 19) ^ c2 >>> 10) | 0;
          }
          let [a, bb, c, d, e, f, g, hh] = h;
          for (let i = 0; i < 64; i++) {
            const t1 = hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
            const t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & bb ^ a & c ^ bb & c) | 0;
            hh = g;
            g = f;
            f = e;
            e = d + t1 | 0;
            d = c;
            c = bb;
            bb = a;
            a = t1 + t2 | 0;
          }
          [a, bb, c, d, e, f, g, hh].forEach((v, i) => {
            h[i] = h[i] + v | 0;
          });
        }
        const out = new Uint8Array(32);
        const ov = new DataView(out.buffer);
        h.forEach((v, i) => ov.setUint32(i * 4, v));
        return out;
      }
      var hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
      module.exports = { sha256, hex };
    }
  });

  // scenario/users.js
  var require_users = __commonJS({
    "scenario/users.js"(exports, module) {
      "use strict";
      init_buffer();
      var u = (id, msp, role, label) => ({ id, msp, role, label });
      var USERS = [
        u("canton-zug", "GovernmentMSP", "authority", "Cantonal authority"),
        u("alpnet", "TelecomMSP", "provider", "AlpNet Telecom"),
        u("school-hall", "ShelterMSP", "provider", "School Hall Cham"),
        u("sports-centre", "ShelterMSP", "provider", "Sports Centre Baar"),
        u("central-kitchen", "FoodMSP", "provider", "Central Kitchen"),
        u("valley-clinic", "MedicalMSP", "provider", "Valley Clinic"),
        u("lake-coaches", "TransportMSP", "provider", "Lake Coaches"),
        u("relief-corps", "NgoMSP", "provider", "Relief Corps"),
        u("resident-01", "GovernmentMSP", "resident", "Resident 01"),
        u("resident-02", "GovernmentMSP", "resident", "Resident 02"),
        u("resident-03", "GovernmentMSP", "resident", "Resident 03"),
        u("hygeia-operator", "HygeiaMSP", "operator", "Hygeia operator"),
        u("investor-a", "HygeiaMSP", "investor", "Investor A"),
        u("investor-b", "HygeiaMSP", "investor", "Investor B")
      ];
      var ZONES = { zug: "Zug", baar: "Baar", cham: "Cham", steinhausen: "Steinhausen", unteraegeri: "Unter\xE4geri", menzingen: "Menzingen" };
      var ORGS = [
        { msp: "GovernmentMSP", name: "Government", channels: ["relief", "invest"], peers: 2 },
        { msp: "TelecomMSP", name: "Telecom", channels: ["relief"], peers: 1 },
        { msp: "ShelterMSP", name: "Shelter", channels: ["relief"], peers: 1 },
        { msp: "FoodMSP", name: "Food", channels: ["relief"], peers: 1 },
        { msp: "MedicalMSP", name: "Medical", channels: ["relief"], peers: 1 },
        { msp: "TransportMSP", name: "Transport", channels: ["relief"], peers: 1 },
        { msp: "NgoMSP", name: "NGO", channels: ["relief", "invest"], peers: 1 },
        { msp: "HygeiaMSP", name: "Hygeia", channels: ["invest"], peers: 1 }
      ];
      var PRIVATE_ENDORSERS = {
        SubmitIdentity: ["GovernmentMSP"],
        EraseIdentity: ["GovernmentMSP"],
        CheckIdentity: ["GovernmentMSP"],
        SubmitMedical: ["MedicalMSP"],
        EraseMedical: ["MedicalMSP"],
        ReadMedical: ["MedicalMSP"],
        SubmitLocation: ["TelecomMSP"]
      };
      module.exports = { USERS, ZONES, ORGS, PRIVATE_ENDORSERS };
    }
  });

  // web/src/contract-stub.js
  var require_contract_stub = __commonJS({
    "web/src/contract-stub.js"(exports, module) {
      "use strict";
      init_buffer();
      var Contract = class {
        constructor(name) {
          this.name = name;
        }
      };
      module.exports = { Contract };
    }
  });

  // chaincode/lib/base.js
  var require_base = __commonJS({
    "chaincode/lib/base.js"(exports, module) {
      "use strict";
      init_buffer();
      var { Contract } = require_contract_stub();
      var SECTOR = {
        GovernmentMSP: "government",
        TelecomMSP: "telecom",
        ShelterMSP: "shelter",
        FoodMSP: "food",
        MedicalMSP: "medical",
        TransportMSP: "transport",
        NgoMSP: "ngo",
        HygeiaMSP: "hygeia"
      };
      function need(cond, msg) {
        if (!cond) throw new Error(msg);
      }
      function parse(json, what) {
        let v;
        try {
          v = JSON.parse(json);
        } catch (e) {
          throw new Error(`${what} must be valid JSON`);
        }
        need(v && typeof v === "object" && !Array.isArray(v), `${what} must be a JSON object`);
        return v;
      }
      var int = (v, what, min = 1, max = Number.MAX_SAFE_INTEGER) => {
        const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
        need(Number.isSafeInteger(n) && n >= min && n <= max, `${what} must be a whole number of at least ${min}`);
        return n;
      };
      var text = (v, what, max = 300) => {
        need(typeof v === "string" && v.trim().length > 0 && v.length <= max, `${what} is required (max ${max} characters)`);
        return v.trim();
      };
      var day = (v, what) => {
        need(typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v, `${what} must be a date like 2030-12-31`);
        return v;
      };
      var ident = (v, what = "id") => {
        need(typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(v), `${what} must be 2-64 letters, digits, - or _`);
        return v;
      };
      var LedgerContract = class extends Contract {
        caller(ctx) {
          const ci = ctx.clientIdentity;
          const msp = ci.getMSPID();
          return { msp, sector: SECTOR[msp], role: ci.getAttributeValue("hygeia.role"), id: ci.getAttributeValue("hygeia.id") };
        }
        now(ctx) {
          const t = ctx.stub.getTxTimestamp();
          const s = typeof t.seconds === "object" ? t.seconds.toNumber() : Number(t.seconds);
          return new Date(s * 1e3 + Math.floor(t.nanos / 1e6)).toISOString();
        }
        key(ctx, type, id) {
          return ctx.stub.createCompositeKey(type, Array.isArray(id) ? id : [id]);
        }
        async get(ctx, type, id) {
          const b = await ctx.stub.getState(this.key(ctx, type, id));
          return b && b.length ? JSON.parse(import_buffer.Buffer.from(b).toString("utf8")) : null;
        }
        async must(ctx, type, id) {
          const d = await this.get(ctx, type, id);
          need(d, `${type} ${Array.isArray(id) ? id.join("/") : id} does not exist`);
          return d;
        }
        async put(ctx, type, id, doc) {
          doc.type = type;
          doc.updatedAt = this.now(ctx);
          doc.updatedBy = this.caller(ctx).id || this.caller(ctx).msp;
          await ctx.stub.putState(this.key(ctx, type, id), import_buffer.Buffer.from(JSON.stringify(doc)));
          return doc;
        }
        async create(ctx, type, id, doc) {
          need(!await this.get(ctx, type, id), `${type} ${Array.isArray(id) ? id.join("/") : id} already exists`);
          doc.createdAt = this.now(ctx);
          return this.put(ctx, type, id, doc);
        }
        async list(ctx, type, prefix = []) {
          const out = [];
          const it = await ctx.stub.getStateByPartialCompositeKey(type, prefix);
          try {
            for (let r = await it.next(); !r.done; r = await it.next()) {
              out.push(JSON.parse(import_buffer.Buffer.from(r.value.value).toString("utf8")));
            }
          } finally {
            await it.close();
          }
          return out;
        }
        event(ctx, name, payload) {
          ctx.stub.setEvent(name, import_buffer.Buffer.from(JSON.stringify(payload)));
        }
        async historyOf(ctx, type, id) {
          const out = [];
          const it = await ctx.stub.getHistoryForKey(this.key(ctx, type, id));
          try {
            for (let r = await it.next(); !r.done; r = await it.next()) {
              const v = r.value;
              const s = typeof v.timestamp.seconds === "object" ? v.timestamp.seconds.toNumber() : Number(v.timestamp.seconds);
              out.push({
                txId: v.txId,
                at: new Date(s * 1e3 + Math.floor(v.timestamp.nanos / 1e6)).toISOString(),
                deleted: !!v.isDelete,
                value: v.value && v.value.length ? JSON.parse(import_buffer.Buffer.from(v.value).toString("utf8")) : null
              });
            }
          } finally {
            await it.close();
          }
          return out.sort((a, b) => a.at < b.at ? -1 : 1);
        }
      };
      module.exports = { LedgerContract, SECTOR, need, parse, int, text, day, ident };
    }
  });

  // simulator/fabric-shim-stub.js
  var require_fabric_shim_stub = __commonJS({
    "simulator/fabric-shim-stub.js"(exports, module) {
      "use strict";
      init_buffer();
      var KeyEndorsementPolicy = class {
        addOrgs(role, ...orgs) {
          this.org = orgs[0];
        }
        getPolicy() {
          return this.org;
        }
      };
      module.exports = { KeyEndorsementPolicy };
    }
  });

  // chaincode/lib/policy.js
  var require_policy = __commonJS({
    "chaincode/lib/policy.js"(exports, module) {
      "use strict";
      init_buffer();
      module.exports.requireOrg = async function requireOrg(ctx, key, msp) {
        const { KeyEndorsementPolicy } = require_fabric_shim_stub();
        const p = new KeyEndorsementPolicy();
        p.addOrgs("PEER", msp);
        await ctx.stub.setStateValidationParameter(key, p.getPolicy());
      };
    }
  });

  // chaincode/lib/relief.js
  var require_relief = __commonJS({
    "chaincode/lib/relief.js"(exports, module) {
      "use strict";
      init_buffer();
      var { LedgerContract, need, parse, int, text, day, ident } = require_base();
      var { requireOrg } = require_policy();
      var GOV = "GovernmentMSP";
      var IDENTITY = "residentIdentity";
      var MEDICAL = "residentMedical";
      var LOCATION = "rescueLocation";
      var RISK = ["low", "elevated", "high"];
      var HOLD_HOURS = 12;
      var SERVICES = ["food", "medical", "family", "accessible", "pets"];
      function validAhv(v) {
        const d = String(v || "").replace(/\D/g, "");
        if (!/^756\d{10}$/.test(d)) return false;
        const sum = [...d.slice(0, 12)].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
        return (10 - sum % 10) % 10 === Number(d[12]);
      }
      var ReliefContract = class extends LedgerContract {
        constructor() {
          super("relief");
        }
        // ---------- who may do what ----------
        authority(ctx) {
          const c = this.caller(ctx);
          need(c.msp === GOV && c.role === "authority", "Only a government authority can do this");
          return c;
        }
        async provider(ctx, sectors) {
          const c = this.caller(ctx);
          need(c.role === "provider" && c.id, "Only a registered provider can do this");
          const p = await this.must(ctx, "provider", c.id);
          need(p.msp === c.msp, "Provider belongs to another organisation");
          need(p.status === "approved", `Provider ${c.id} has not been approved by the government`);
          if (sectors) need(sectors.includes(p.sector), `Only these sectors can do this: ${sectors.join(", ")}`);
          return p;
        }
        async activeResident(ctx, residentId) {
          const r = await this.must(ctx, "resident", residentId);
          need(r.status === "approved", `Resident ${residentId} has not been approved by the authorities`);
          return r;
        }
        /** The resident personally, or an approved provider / authority acting for someone without a phone. */
        async forResident(ctx, residentId) {
          const c = this.caller(ctx);
          if (c.role === "resident") need(c.id === residentId, "Residents can only act for themselves");
          else if (c.role === "provider") await this.provider(ctx);
          else this.authority(ctx);
          return this.activeResident(ctx, residentId);
        }
        /**
         * For steps that lead to a payment: the resident, a government authority or an NGO. Shelters and carriers are
         * paid per person, so they may not create the request they are later paid for.
         */
        async forResidentUnpaid(ctx, residentId) {
          const c = this.caller(ctx);
          if (c.role === "provider") await this.provider(ctx, ["ngo"]);
          return this.forResident(ctx, residentId);
        }
        transient(ctx, field) {
          const m = ctx.stub.getTransient();
          const b = m && m.get(field);
          need(b && b.length, `Private field "${field}" must be sent as transient data`);
          return parse(import_buffer.Buffer.from(b).toString("utf8"), field);
        }
        // ---------- secure registration ----------
        // Personal data goes in first, in its own transaction that only a government peer executes.
        // Everyone else on the channel sees only a salted hash.
        async SubmitIdentity(ctx, residentId) {
          ident(residentId, "residentId");
          const c = this.caller(ctx);
          need(c.role === "resident" && c.id === residentId || c.msp === GOV && c.role === "authority", "Not your identity record");
          const known = await this.get(ctx, "resident", residentId);
          need(!known, "The identity cannot be changed once registration has been submitted");
          const p = this.transient(ctx, "identity");
          text(p.name, "name");
          day(p.birthDate, "birthDate");
          text(p.salt, "salt", 128);
          need(p.salt.length >= 16, "salt must be at least 16 characters");
          need(validAhv(p.ahv), "AHV number is not valid");
          await ctx.stub.putPrivateData(
            IDENTITY,
            residentId,
            import_buffer.Buffer.from(JSON.stringify({ residentId, name: p.name, birthDate: p.birthDate, ahv: p.ahv.replace(/\D/g, ""), contact: p.contact || "", salt: p.salt }))
          );
          return { residentId };
        }
        async ApplyResident(ctx, residentId, zone) {
          const c = this.caller(ctx);
          need(c.role === "resident" && c.id === residentId || c.msp === GOV && c.role === "authority", "Residents can only register themselves");
          const h = await ctx.stub.getPrivateDataHash(IDENTITY, residentId);
          need(h && h.length, "Submit the identity record first");
          return this.create(ctx, "resident", residentId, {
            id: residentId,
            zone: ident(zone, "zone"),
            status: "pending",
            shelterId: null,
            identityHash: import_buffer.Buffer.from(h).toString("hex")
          });
        }
        async CheckIdentity(ctx, residentId) {
          this.authority(ctx);
          const b = await ctx.stub.getPrivateData(IDENTITY, residentId);
          need(b && b.length, "No identity record");
          const me = JSON.parse(import_buffer.Buffer.from(b).toString("utf8"));
          const duplicates = [];
          const res = await ctx.stub.getPrivateDataByRange(IDENTITY, "", "");
          const it = res.iterator || res;
          for (let r = await it.next(); !r.done; r = await it.next()) {
            const o = JSON.parse(import_buffer.Buffer.from(r.value.value).toString("utf8"));
            if (o.ahv === me.ahv && o.residentId !== residentId) duplicates.push(o.residentId);
          }
          await it.close();
          return { residentId, name: me.name, birthDate: me.birthDate, ahv: me.ahv, ahvValid: validAhv(me.ahv), duplicates };
        }
        async DecideResident(ctx, residentId, decision) {
          this.authority(ctx);
          need(["approved", "rejected"].includes(decision), "decision must be approved or rejected");
          const r = await this.must(ctx, "resident", residentId);
          need(r.status === "pending", `Resident is already ${r.status}`);
          r.status = decision;
          this.event(ctx, "ResidentDecided", { residentId, decision });
          return this.put(ctx, "resident", residentId, r);
        }
        async SubmitMedical(ctx, residentId) {
          const c = this.caller(ctx);
          if (c.role === "resident") need(c.id === residentId, "Not your medical record");
          else await this.provider(ctx, ["medical"]);
          const p = this.transient(ctx, "medical");
          text(p.salt, "salt", 128);
          await ctx.stub.putPrivateData(MEDICAL, residentId, import_buffer.Buffer.from(JSON.stringify({ residentId, needs: text(p.needs, "needs", 1e3), salt: p.salt })));
          return { residentId };
        }
        async ReadMedical(ctx, residentId) {
          await this.provider(ctx, ["medical"]);
          const b = await ctx.stub.getPrivateData(MEDICAL, residentId);
          if (!b || !b.length) return { residentId, needs: null };
          const { needs } = JSON.parse(import_buffer.Buffer.from(b).toString("utf8"));
          return { residentId, needs };
        }
        // Right to erasure: the private copy is purged from peers, the pseudonymous history stays.
        async EraseIdentity(ctx, residentId) {
          const c = this.caller(ctx);
          need(c.role === "resident" && c.id === residentId || c.msp === GOV && c.role === "authority", "Not your identity record");
          await ctx.stub.purgePrivateData(IDENTITY, residentId);
          return { residentId, erased: IDENTITY };
        }
        async EraseMedical(ctx, residentId) {
          const c = this.caller(ctx);
          need(c.role === "resident" && c.id === residentId, "Only the resident can erase this");
          await ctx.stub.purgePrivateData(MEDICAL, residentId);
          return { residentId, erased: MEDICAL };
        }
        async ApplyProvider(ctx, providerId, json) {
          const c = this.caller(ctx);
          need(c.role === "provider" && c.id === providerId, "Providers can only register themselves");
          need(c.sector && !["government", "hygeia"].includes(c.sector), "This organisation cannot register providers");
          const p = parse(json, "provider");
          const doc = { id: providerId, name: text(p.name, "name", 100), msp: c.msp, sector: c.sector, zone: ident(p.zone, "zone"), status: "pending" };
          if (c.sector === "shelter") {
            const services = p.services || [];
            need(Array.isArray(services) && services.every((s) => SERVICES.includes(s)), `services must be from: ${SERVICES.join(", ")}`);
            Object.assign(doc, { beds: int(p.beds, "beds"), occupied: 0, reserved: 0, services });
          }
          if (c.sector === "medical") Object.assign(doc, { staff: int(p.staff, "staff", 0), deployed: 0 });
          if (c.sector === "transport") Object.assign(doc, { seats: int(p.seats, "seats"), inUse: 0, vehicle: text(p.vehicle, "vehicle", 60), covers: (p.covers || [doc.zone]).map((z) => ident(z, "zone")) });
          return this.create(ctx, "provider", providerId, doc);
        }
        async DecideProvider(ctx, providerId, decision) {
          this.authority(ctx);
          need(["approved", "rejected", "suspended"].includes(decision), "decision must be approved, rejected or suspended");
          const p = await this.must(ctx, "provider", providerId);
          p.status = decision;
          this.event(ctx, "ProviderDecided", { providerId, decision });
          return this.put(ctx, "provider", providerId, p);
        }
        // ---------- disaster and communications ----------
        async DeclareDisaster(ctx, disasterId, json) {
          this.authority(ctx);
          ident(disasterId, "disasterId");
          const d = parse(json, "disaster");
          need(d.zones && Object.keys(d.zones).length, "At least one zone is required");
          for (const [z, r] of Object.entries(d.zones)) {
            ident(z, "zone");
            need(RISK.includes(r), `risk must be from: ${RISK.join(", ")}`);
          }
          const budgetKey = this.key(ctx, "budget", disasterId);
          await this.create(ctx, "budget", disasterId, { disasterId, total: int(d.budgetRappen, "budgetRappen", 0), committed: 0 });
          await requireOrg(ctx, budgetKey, GOV);
          this.event(ctx, "DisasterDeclared", { disasterId });
          return this.create(ctx, "disaster", disasterId, { id: disasterId, name: text(d.name, "name", 100), kind: text(d.kind, "kind", 40), zones: d.zones, status: "active" });
        }
        async SetZoneRisk(ctx, disasterId, zone, risk) {
          this.authority(ctx);
          need(RISK.includes(risk), `risk must be from: ${RISK.join(", ")}`);
          const d = await this.activeDisaster(ctx, disasterId);
          d.zones[ident(zone, "zone")] = risk;
          return this.put(ctx, "disaster", disasterId, d);
        }
        async CloseDisaster(ctx, disasterId) {
          this.authority(ctx);
          const d = await this.activeDisaster(ctx, disasterId);
          d.status = "closed";
          return this.put(ctx, "disaster", disasterId, d);
        }
        async activeDisaster(ctx, id) {
          const d = await this.must(ctx, "disaster", id);
          need(d.status === "active", `Disaster ${id} is ${d.status}`);
          return d;
        }
        async PublishAlert(ctx, alertId, json) {
          const c = this.caller(ctx);
          if (c.msp === GOV) this.authority(ctx);
          else await this.provider(ctx, ["telecom"]);
          const a = parse(json, "alert");
          await this.activeDisaster(ctx, a.disasterId);
          this.event(ctx, "Alert", { alertId });
          return this.create(ctx, "alert", ident(alertId), {
            id: alertId,
            disasterId: a.disasterId,
            zone: a.zone ? ident(a.zone, "zone") : null,
            message: text(a.message, "message", 500),
            source: text(a.source, "source", 100),
            status: "verified",
            by: c.id
          });
        }
        /** Social-media information enters as unverified and is never shown as fact until a second party checks it. */
        async SubmitReport(ctx, reportId, json) {
          const c = this.caller(ctx);
          if (c.role === "resident") await this.activeResident(ctx, c.id);
          else if (c.role === "provider") await this.provider(ctx);
          else this.authority(ctx);
          const a = parse(json, "report");
          await this.activeDisaster(ctx, a.disasterId);
          return this.create(ctx, "alert", ident(reportId), {
            id: reportId,
            disasterId: a.disasterId,
            zone: a.zone ? ident(a.zone, "zone") : null,
            message: text(a.message, "message", 500),
            source: text(a.source, "source", 100),
            status: "unverified",
            by: c.id
          });
        }
        async ValidateReport(ctx, reportId, verdict) {
          const c = this.caller(ctx);
          if (c.msp === GOV) this.authority(ctx);
          else await this.provider(ctx, ["telecom", "ngo"]);
          need(["verified", "false"].includes(verdict), "verdict must be verified or false");
          const a = await this.must(ctx, "alert", reportId);
          need(a.status === "unverified", `Report is already ${a.status}`);
          need(a.by !== c.id, "A report cannot be validated by whoever submitted it");
          a.status = verdict;
          a.validatedBy = c.id;
          this.event(ctx, "ReportValidated", { reportId, verdict });
          return this.put(ctx, "alert", reportId, a);
        }
        // ---------- money: agreements and automatic disbursement ----------
        async CreateAgreement(ctx, disasterId, providerId, json) {
          this.authority(ctx);
          await this.activeDisaster(ctx, disasterId);
          const p = await this.must(ctx, "provider", providerId);
          need(p.status === "approved", "Provider is not approved");
          const a = parse(json, "agreement");
          const cap = int(a.capRappen, "capRappen");
          await this.commit(ctx, disasterId, cap);
          const id = [disasterId, providerId];
          const doc = await this.create(ctx, "agreement", id, {
            id: id.join("/"),
            disasterId,
            providerId,
            cap,
            spent: 0,
            perPerson: int(a.perPersonRappen || 0, "perPersonRappen", 0),
            status: "active"
          });
          await requireOrg(ctx, this.key(ctx, "agreement", id), GOV);
          return doc;
        }
        async commit(ctx, disasterId, amount) {
          const b = await this.must(ctx, "budget", disasterId);
          need(b.committed + amount <= b.total, "This would exceed the disaster budget");
          b.committed += amount;
          await this.put(ctx, "budget", disasterId, b);
        }
        /**
         * Called when a service has been validated by its designated validator. Pays under the agreement
         * if one exists with room left; otherwise queues a funding request for a manual decision.
         */
        async settle(ctx, { kind, id, disasterId, providerId, amount, reason }) {
          if (amount <= 0) return null;
          const ref = `PAY-${kind}-${id}`;
          const p = await this.must(ctx, "provider", providerId);
          if (p.status !== "approved") {
            return this.create(ctx, "payment", ref, { id: ref, disasterId, providerId, amount, reason, status: "awaiting approval", basis: `provider is ${p.status}` });
          }
          const a = await this.get(ctx, "agreement", [disasterId, providerId]);
          if (a && a.status === "active" && a.spent + amount <= a.cap) {
            a.spent += amount;
            await this.put(ctx, "agreement", [disasterId, providerId], a);
            return this.create(ctx, "payment", ref, { id: ref, disasterId, providerId, amount, reason, status: "released", basis: "smart contract" });
          }
          return this.create(ctx, "payment", ref, {
            id: ref,
            disasterId,
            providerId,
            amount,
            reason,
            status: "awaiting approval",
            basis: a ? "agreement limit reached" : "no agreement in place"
          });
        }
        rate(a, people) {
          return a ? a.perPerson * people : 0;
        }
        async RequestFunding(ctx, requestId, json) {
          const p = await this.provider(ctx);
          need(!/^pay-/i.test(requestId), "Ids starting with PAY- are reserved for automatic payments");
          const r = parse(json, "request");
          await this.activeDisaster(ctx, r.disasterId);
          return this.create(ctx, "payment", ident(requestId), {
            id: requestId,
            disasterId: r.disasterId,
            providerId: p.id,
            amount: int(r.amountRappen, "amountRappen"),
            reason: text(r.reason, "reason"),
            status: "awaiting approval",
            basis: "no agreement in place"
          });
        }
        async DecideFunding(ctx, paymentId, decision) {
          const c = this.authority(ctx);
          need(["released", "refused"].includes(decision), "decision must be released or refused");
          const p = await this.must(ctx, "payment", paymentId);
          need(p.status === "awaiting approval", `Payment is already ${p.status}`);
          if (decision === "released") await this.commit(ctx, p.disasterId, p.amount);
          p.status = decision;
          p.decidedBy = c.id;
          this.event(ctx, "FundingDecided", { paymentId, decision });
          return this.put(ctx, "payment", paymentId, p);
        }
        // ---------- shelter ----------
        async UpdateShelter(ctx, json) {
          const p = await this.provider(ctx, ["shelter"]);
          const u = parse(json, "shelter");
          if (u.beds !== void 0) {
            p.beds = int(u.beds, "beds");
            need(p.beds >= p.occupied + p.reserved, "More people are already placed than that");
          }
          if (u.services) {
            need(u.services.every((s) => SERVICES.includes(s)), "Unknown service");
            p.services = u.services;
          }
          return this.put(ctx, "provider", p.id, p);
        }
        async RequestShelter(ctx, requestId, json) {
          const r = parse(json, "request");
          const res = await this.forResidentUnpaid(ctx, r.residentId);
          need(!res.shelterId, "Resident is already in a shelter");
          need(!res.shelterRequestId, `Resident already has an open request (${res.shelterRequestId}). Cancel it first`);
          await this.activeDisaster(ctx, r.disasterId);
          const needs = r.needs || [];
          need(needs.every((s) => SERVICES.includes(s)), `needs must be from: ${SERVICES.join(", ")}`);
          const doc = await this.create(ctx, "shelterRequest", ident(requestId), {
            id: requestId,
            disasterId: r.disasterId,
            residentId: r.residentId,
            zone: ident(r.zone, "zone"),
            people: int(r.people, "people", 1, 50),
            needs,
            status: "open",
            shelterId: null,
            requestedBy: this.caller(ctx).id,
            tripId: null
          });
          res.shelterRequestId = requestId;
          await this.put(ctx, "resident", res.id, res);
          return doc;
        }
        /** Read-only. Safe zones only, all needs met, same zone first, then the most free beds. */
        async MatchShelters(ctx, requestId) {
          const r = await this.must(ctx, "shelterRequest", requestId);
          const d = await this.must(ctx, "disaster", r.disasterId);
          return (await this.list(ctx, "provider")).filter((p) => p.sector === "shelter" && p.status === "approved" && d.zones[p.zone] !== "high").map((p) => ({ id: p.id, name: p.name, zone: p.zone, free: p.beds - p.occupied - p.reserved, sameZone: p.zone === r.zone, meets: r.needs.every((n) => p.services.includes(n)) })).filter((p) => p.free >= r.people && p.meets).sort((a, b) => b.sameZone - a.sameZone || b.free - a.free || (a.id < b.id ? -1 : 1));
        }
        async ReserveShelter(ctx, requestId, shelterId) {
          const r = await this.must(ctx, "shelterRequest", requestId);
          await this.forResidentUnpaid(ctx, r.residentId);
          need(r.status === "open", `Request is already ${r.status}`);
          const d = await this.activeDisaster(ctx, r.disasterId);
          const s = await this.must(ctx, "provider", shelterId);
          need(s.sector === "shelter" && s.status === "approved", "Not an approved shelter");
          need(d.zones[s.zone] !== "high", "That shelter is in a high-risk zone");
          need(r.needs.every((n) => s.services.includes(n)), "That shelter does not meet all the needs");
          need(s.beds - s.occupied - s.reserved >= r.people, "Not enough free beds");
          s.reserved += r.people;
          r.status = "reserved";
          r.shelterId = shelterId;
          r.heldUntil = new Date(Date.parse(this.now(ctx)) + HOLD_HOURS * 36e5).toISOString();
          await this.put(ctx, "provider", shelterId, s);
          return this.put(ctx, "shelterRequest", requestId, r);
        }
        /** The resident side can cancel at any time. The shelter can release a place only once the holding time has passed. */
        async CancelShelter(ctx, requestId) {
          const r = await this.must(ctx, "shelterRequest", requestId);
          need(["open", "reserved"].includes(r.status), `Request is already ${r.status}`);
          const c = this.caller(ctx);
          if (c.role === "provider" && c.id === r.shelterId) {
            await this.provider(ctx, ["shelter"]);
            need(r.heldUntil <= this.now(ctx), `The place is held until ${r.heldUntil}`);
            r.status = "not used";
          } else {
            await this.forResidentUnpaid(ctx, r.residentId);
            r.status = "cancelled";
          }
          if (r.shelterId) {
            const s = await this.must(ctx, "provider", r.shelterId);
            s.reserved -= r.people;
            await this.put(ctx, "provider", s.id, s);
          }
          const res = await this.must(ctx, "resident", r.residentId);
          res.shelterRequestId = null;
          await this.put(ctx, "resident", res.id, res);
          return this.put(ctx, "shelterRequest", requestId, r);
        }
        /** The shelter validates that the resident has actually joined. This is what releases its payment. */
        async ConfirmArrival(ctx, requestId) {
          const s = await this.provider(ctx, ["shelter"]);
          const r = await this.must(ctx, "shelterRequest", requestId);
          need(r.shelterId === s.id, "Reserved at another shelter");
          need(r.status === "reserved", `Request is ${r.status}`);
          const res = await this.must(ctx, "resident", r.residentId);
          need(!res.shelterId, "Resident is already in a shelter");
          s.reserved -= r.people;
          s.occupied += r.people;
          r.status = "arrived";
          res.shelterId = s.id;
          await this.put(ctx, "provider", s.id, s);
          await this.put(ctx, "resident", r.residentId, res);
          const a = await this.get(ctx, "agreement", [r.disasterId, s.id]);
          await this.settle(ctx, { kind: "shelter", id: requestId, disasterId: r.disasterId, providerId: s.id, amount: this.rate(a, r.people), reason: `Shelter for ${r.people} (${requestId})` });
          for (const m of await this.list(ctx, "missing", [r.residentId])) {
            if (m.status !== "safe") {
              m.status = "safe";
              m.resolution = `Checked in at ${s.id}`;
              await this.put(ctx, "missing", [r.residentId, m.id], m);
            }
          }
          this.event(ctx, "ArrivalConfirmed", { requestId, shelterId: s.id });
          return this.put(ctx, "shelterRequest", requestId, r);
        }
        async CheckOut(ctx, requestId) {
          const s = await this.provider(ctx, ["shelter"]);
          const r = await this.must(ctx, "shelterRequest", requestId);
          need(r.shelterId === s.id && r.status === "arrived", "Not currently at this shelter");
          const res = await this.must(ctx, "resident", r.residentId);
          s.occupied -= r.people;
          r.status = "left";
          res.shelterId = null;
          res.shelterRequestId = null;
          await this.put(ctx, "provider", s.id, s);
          await this.put(ctx, "resident", r.residentId, res);
          return this.put(ctx, "shelterRequest", requestId, r);
        }
        // ---------- food and medical supplies ----------
        async PublishStock(ctx, stockId, json) {
          const p = await this.provider(ctx, ["food", "medical"]);
          const s = parse(json, "stock");
          const doc = {
            id: stockId,
            providerId: p.id,
            sector: p.sector,
            item: text(s.item, "item", 80),
            unit: text(s.unit, "unit", 20),
            onHand: int(s.quantity, "quantity"),
            reserved: 0,
            unitPrice: int(s.unitPriceRappen, "unitPriceRappen", 0),
            zone: p.zone
          };
          if (p.sector === "medical") Object.assign(doc, { lot: text(s.lot, "lot", 40), expires: day(s.expires, "expires") });
          return this.create(ctx, "stock", ident(stockId), doc);
        }
        /**
         * An order only reads the stock record. It is reserved at dispatch, by the one supplier that owns it.
         * If orders changed the stock themselves, sites ordering at the same moment would invalidate each other.
         */
        async OrderSupplies(ctx, orderId, json) {
          const to = await this.provider(ctx, ["shelter", "ngo", "medical"]);
          const o = parse(json, "order");
          await this.activeDisaster(ctx, o.disasterId);
          const s = await this.must(ctx, "stock", o.stockId);
          need(s.providerId !== to.id, "You cannot order from yourself");
          if (s.expires) need(s.expires >= this.now(ctx).slice(0, 10), `Lot ${s.lot} has expired`);
          const qty = int(o.quantity, "quantity");
          need(s.onHand - s.reserved >= qty, `Only ${s.onHand - s.reserved} ${s.unit} available`);
          return this.create(ctx, "order", ident(orderId), {
            id: orderId,
            disasterId: o.disasterId,
            stockId: s.id,
            item: s.item,
            unit: s.unit,
            lot: s.lot || null,
            quantity: qty,
            unitPrice: s.unitPrice,
            supplierId: s.providerId,
            deliverTo: to.id,
            carrierId: null,
            received: null,
            status: "ordered"
          });
        }
        async DispatchOrder(ctx, orderId, carrierId) {
          const p = await this.provider(ctx, ["food", "medical"]);
          const o = await this.must(ctx, "order", orderId);
          need(o.supplierId === p.id, "Not your order");
          need(o.status === "ordered", `Order is ${o.status}`);
          if (carrierId) {
            const t = await this.must(ctx, "provider", carrierId);
            need(t.sector === "transport" && t.status === "approved", "Not an approved carrier");
            o.carrierId = carrierId;
          }
          const s = await this.must(ctx, "stock", o.stockId);
          need(s.onHand - s.reserved >= o.quantity, `Only ${s.onHand - s.reserved} ${s.unit} left`);
          s.reserved += o.quantity;
          await this.put(ctx, "stock", s.id, s);
          o.status = "in transit";
          return this.put(ctx, "order", orderId, o);
        }
        /** Receipt is validated by an NGO or by the receiving site, never by the supplier that gets paid. */
        async ValidateReceipt(ctx, orderId, received) {
          const v = await this.provider(ctx, ["ngo", "shelter", "medical"]);
          const o = await this.must(ctx, "order", orderId);
          need(v.id !== o.supplierId, "A supplier cannot validate its own delivery");
          need(v.sector === "ngo" || v.id === o.deliverTo, "Only an NGO or the receiving site can validate this");
          need(o.status === "in transit", `Order is ${o.status}`);
          const n = int(received, "received", 0, o.quantity);
          const s = await this.must(ctx, "stock", o.stockId);
          s.reserved -= o.quantity;
          s.onHand -= o.quantity;
          o.received = n;
          o.shortfall = o.quantity - n;
          o.validatedBy = v.id;
          o.status = "delivered";
          await this.put(ctx, "stock", s.id, s);
          await this.settle(ctx, { kind: "order", id: orderId, disasterId: o.disasterId, providerId: o.supplierId, amount: n * o.unitPrice, reason: `${n} ${o.unit} ${o.item} (${orderId})` });
          this.event(ctx, "ReceiptValidated", { orderId, received: n });
          return this.put(ctx, "order", orderId, o);
        }
        // ---------- medical care ----------
        async RequestCare(ctx, careId, json) {
          const r = parse(json, "request");
          await this.forResident(ctx, r.residentId);
          await this.activeDisaster(ctx, r.disasterId);
          need(["routine", "urgent", "critical"].includes(r.urgency), "urgency must be routine, urgent or critical");
          return this.create(ctx, "care", ident(careId), {
            id: careId,
            disasterId: r.disasterId,
            residentId: r.residentId,
            zone: ident(r.zone, "zone"),
            urgency: r.urgency,
            status: "open",
            providerId: null,
            staff: 0
          });
        }
        async DeployStaff(ctx, careId, staff) {
          const p = await this.provider(ctx, ["medical"]);
          const c = await this.must(ctx, "care", careId);
          need(c.status === "open", `Request is ${c.status}`);
          const n = int(staff, "staff");
          need(p.staff - p.deployed >= n, `Only ${p.staff - p.deployed} staff available`);
          p.deployed += n;
          Object.assign(c, { status: "deployed", providerId: p.id, staff: n });
          await this.put(ctx, "provider", p.id, p);
          return this.put(ctx, "care", careId, c);
        }
        async CompleteCare(ctx, careId) {
          const p = await this.provider(ctx, ["medical"]);
          const c = await this.must(ctx, "care", careId);
          need(c.providerId === p.id && c.status === "deployed", "Not your open deployment");
          p.deployed -= c.staff;
          c.status = "treated";
          await this.put(ctx, "provider", p.id, p);
          return this.put(ctx, "care", careId, c);
        }
        // ---------- transport ----------
        async RequestTransport(ctx, tripId, json) {
          const t = parse(json, "trip");
          const r = await this.must(ctx, "shelterRequest", t.shelterRequestId);
          await this.forResidentUnpaid(ctx, r.residentId);
          need(r.status === "reserved", "A shelter place must be reserved first");
          need(!r.tripId, `Transport was already requested (${r.tripId})`);
          r.tripId = tripId;
          await this.put(ctx, "shelterRequest", r.id, r);
          return this.create(ctx, "trip", ident(tripId), {
            id: tripId,
            disasterId: r.disasterId,
            shelterRequestId: r.id,
            from: r.zone,
            shelterId: r.shelterId,
            people: r.people,
            carrierId: null,
            status: "open"
          });
        }
        async AcceptTrip(ctx, tripId) {
          const p = await this.provider(ctx, ["transport"]);
          const t = await this.must(ctx, "trip", tripId);
          need(t.status === "open", `Trip is ${t.status}`);
          const r = await this.must(ctx, "shelterRequest", t.shelterRequestId);
          need(r.status === "reserved", `The shelter request is ${r.status}`);
          need(p.covers.includes(t.from), `You do not cover ${t.from}`);
          need(p.seats - p.inUse >= t.people, "Not enough free seats");
          p.inUse += t.people;
          t.carrierId = p.id;
          t.status = "under way";
          await this.put(ctx, "provider", p.id, p);
          return this.put(ctx, "trip", tripId, t);
        }
        /** The receiving shelter confirms the drop-off, so a carrier cannot bill for trips that never arrived. */
        async ConfirmDropOff(ctx, tripId) {
          const s = await this.provider(ctx, ["shelter"]);
          const t = await this.must(ctx, "trip", tripId);
          need(t.shelterId === s.id, "That trip goes to another shelter");
          need(t.status === "under way", `Trip is ${t.status}`);
          const p = await this.must(ctx, "provider", t.carrierId);
          p.inUse -= t.people;
          t.status = "completed";
          await this.put(ctx, "provider", p.id, p);
          const a = await this.get(ctx, "agreement", [t.disasterId, p.id]);
          await this.settle(ctx, { kind: "trip", id: tripId, disasterId: t.disasterId, providerId: p.id, amount: this.rate(a, t.people), reason: `Transport of ${t.people} (${tripId})` });
          return this.put(ctx, "trip", tripId, t);
        }
        // ---------- missing persons ----------
        async ReportMissing(ctx, caseId, json) {
          const m = parse(json, "case");
          const c = this.caller(ctx);
          if (c.role === "resident") await this.activeResident(ctx, c.id);
          else if (c.role === "provider") await this.provider(ctx);
          else this.authority(ctx);
          await this.activeDisaster(ctx, m.disasterId);
          const r = await this.must(ctx, "resident", m.residentId);
          const doc = { id: ident(caseId), disasterId: m.disasterId, residentId: m.residentId, zone: null, status: "searching", rescuerId: null, resolution: null };
          if (r.shelterId) {
            doc.status = "safe";
            doc.resolution = `Registered at ${r.shelterId}`;
          }
          this.event(ctx, "MissingReported", { caseId });
          return this.create(ctx, "missing", [m.residentId, caseId], doc);
        }
        /** Exact coordinates go only to rescue organisations. Runs on their peers alone. */
        async SubmitLocation(ctx, caseId) {
          await this.provider(ctx, ["telecom"]);
          const p = this.transient(ctx, "location");
          need(Number.isFinite(p.lat) && Number.isFinite(p.lon), "lat and lon are required");
          text(p.salt, "salt", 128);
          await ctx.stub.putPrivateData(LOCATION, caseId, import_buffer.Buffer.from(JSON.stringify({ caseId, lat: p.lat, lon: p.lon, salt: p.salt })));
          return { caseId };
        }
        async ReadLocation(ctx, caseId) {
          const c = this.caller(ctx);
          if (c.msp === GOV) this.authority(ctx);
          else await this.provider(ctx, ["telecom", "ngo"]);
          const b = await ctx.stub.getPrivateData(LOCATION, caseId);
          need(b && b.length, "No location recorded");
          const { lat, lon } = JSON.parse(import_buffer.Buffer.from(b).toString("utf8"));
          return { caseId, lat, lon };
        }
        /** Everyone sees the zone. A high-risk zone turns the case into a rescue request automatically. */
        async LocateMissing(ctx, residentId, caseId, zone) {
          await this.provider(ctx, ["telecom"]);
          const m = await this.must(ctx, "missing", [residentId, caseId]);
          need(m.status === "searching", `Case is ${m.status}`);
          const d = await this.activeDisaster(ctx, m.disasterId);
          const r = await this.must(ctx, "resident", residentId);
          m.zone = ident(zone, "zone");
          if (r.shelterId) {
            m.status = "safe";
            m.resolution = `Registered at ${r.shelterId}`;
          } else m.status = d.zones[zone] === "high" ? "rescue needed" : "located";
          this.event(ctx, "MissingLocated", { caseId, status: m.status });
          return this.put(ctx, "missing", [residentId, caseId], m);
        }
        async StartRescue(ctx, residentId, caseId) {
          const p = await this.provider(ctx, ["ngo"]);
          const m = await this.must(ctx, "missing", [residentId, caseId]);
          need(["rescue needed", "located"].includes(m.status), `Case is ${m.status}`);
          m.status = "rescue under way";
          m.rescuerId = p.id;
          return this.put(ctx, "missing", [residentId, caseId], m);
        }
        async CompleteRescue(ctx, residentId, caseId, resolution) {
          const p = await this.provider(ctx, ["ngo"]);
          const m = await this.must(ctx, "missing", [residentId, caseId]);
          need(m.rescuerId === p.id && m.status === "rescue under way", "Not your open rescue");
          m.status = "safe";
          m.resolution = text(resolution, "resolution");
          return this.put(ctx, "missing", [residentId, caseId], m);
        }
        // ---------- reading ----------
        async Snapshot(ctx) {
          const out = {};
          for (const t of ["disaster", "budget", "resident", "provider", "agreement", "payment", "alert", "shelterRequest", "stock", "order", "care", "trip", "missing"]) out[t] = await this.list(ctx, t);
          return out;
        }
        async Read(ctx, type, id) {
          return this.must(ctx, type, id.split("/"));
        }
        async History(ctx, type, id) {
          return this.historyOf(ctx, type, id.split("/"));
        }
      };
      module.exports = ReliefContract;
      module.exports.validAhv = validAhv;
    }
  });

  // chaincode/lib/invest.js
  var require_invest = __commonJS({
    "chaincode/lib/invest.js"(exports, module) {
      "use strict";
      init_buffer();
      var { LedgerContract, need, parse, int, text, ident } = require_base();
      var UNIT = 100;
      var SUPPLY = 72e7 * UNIT;
      var FEE_PERCENT = 10;
      var PRICE_USD_CENTS = 10;
      var SCALE = 1e6;
      var fee = (n) => Math.floor(n * FEE_PERCENT / 100);
      var InvestContract = class extends LedgerContract {
        constructor() {
          super("invest");
        }
        operator(ctx) {
          const c = this.caller(ctx);
          need(c.msp === "HygeiaMSP" && c.role === "operator", "Only the Hygeia operator can do this");
          return c;
        }
        investor(ctx) {
          const c = this.caller(ctx);
          need(c.msp === "HygeiaMSP" && c.role === "investor" && c.id, "Only an investor can do this");
          return c.id;
        }
        async wallet(ctx, id) {
          return await this.get(ctx, "wallet", id) || { id, balance: 0, staked: 0, rewardIndex: 0, rewards: 0, lockedUntil: null };
        }
        async takeFee(ctx, amount) {
          if (amount > 0) await this.create(ctx, "fee", ctx.stub.getTxID(), { id: ctx.stub.getTxID(), amount });
        }
        async InitToken(ctx) {
          this.operator(ctx);
          await this.create(ctx, "pool", "sale", { id: "sale", remaining: SUPPLY });
          await this.create(ctx, "pool", "staking", { id: "staking", staked: 0, index: 0, claimed: 0, paidIn: 0 });
          return { supply: SUPPLY / UNIT };
        }
        /** Called by the payment gateway once money has cleared. The 10% commission is taken in HYGA. */
        async RecordPurchase(ctx, walletId, tokens) {
          this.operator(ctx);
          const n = int(tokens, "tokens") * UNIT;
          const sale = await this.must(ctx, "pool", "sale");
          need(sale.remaining >= n, "Not enough tokens left in the sale");
          const w = await this.wallet(ctx, ident(walletId, "walletId"));
          const f = fee(n);
          sale.remaining -= n;
          w.balance += n - f;
          await this.put(ctx, "pool", "sale", sale);
          await this.put(ctx, "wallet", walletId, w);
          await this.takeFee(ctx, f);
          return { walletId, received: (n - f) / UNIT, commission: f / UNIT, paidUsd: n / UNIT * PRICE_USD_CENTS / 100 };
        }
        async Transfer(ctx, to, tokens) {
          const from = this.investor(ctx);
          need(from !== ident(to, "recipient"), "Choose another recipient");
          const n = int(tokens, "tokens") * UNIT;
          const a = await this.wallet(ctx, from);
          need(a.balance >= n, "Not enough HYGA");
          const b = await this.wallet(ctx, to);
          const f = fee(n);
          a.balance -= n;
          b.balance += n - f;
          await this.put(ctx, "wallet", from, a);
          await this.put(ctx, "wallet", to, b);
          await this.takeFee(ctx, f);
          return { from, to, received: (n - f) / UNIT, commission: f / UNIT };
        }
        // ---------- projects ----------
        async CreateProject(ctx, projectId, json) {
          this.operator(ctx);
          const p = parse(json, "project");
          const milestones = (p.milestones || []).map((m) => ({ name: text(m.name, "milestone name", 100), percent: int(m.percent, "percent", 1, 100), attestedBy: null }));
          need(milestones.reduce((s, m) => s + m.percent, 0) === 100, "Milestone percentages must add up to 100");
          return this.create(ctx, "project", ident(projectId), {
            id: projectId,
            name: text(p.name, "name", 100),
            kind: text(p.kind, "kind", 40),
            goal: int(p.goalTokens, "goalTokens") * UNIT,
            raised: 0,
            released: 0,
            beneficiary: ident(p.beneficiary, "beneficiary"),
            milestones,
            status: "funding"
          });
        }
        async FundProject(ctx, projectId, tokens) {
          const id = this.investor(ctx);
          const n = int(tokens, "tokens") * UNIT;
          const p = await this.must(ctx, "project", projectId);
          need(p.status === "funding", `Project is ${p.status}`);
          const w = await this.wallet(ctx, id);
          need(w.balance >= n, "Not enough HYGA");
          const f = fee(n);
          const net = n - f;
          need(p.raised + net <= p.goal, `Only ${Math.floor((p.goal - p.raised) / UNIT)} HYGA still needed after commission`);
          w.balance -= n;
          p.raised += net;
          if (p.raised >= p.goal) p.status = "funded";
          const s = await this.get(ctx, "share", [projectId, id]) || { projectId, walletId: id, amount: 0 };
          s.amount += net;
          await this.put(ctx, "wallet", id, w);
          await this.put(ctx, "project", projectId, p);
          await this.put(ctx, "share", [projectId, id], s);
          await this.takeFee(ctx, f);
          return { projectId, invested: net / UNIT, commission: f / UNIT };
        }
        async StartProject(ctx, projectId) {
          this.operator(ctx);
          const p = await this.must(ctx, "project", projectId);
          need(p.status === "funded" || p.status === "funding", `Project is ${p.status}`);
          need(p.raised > 0, "Nothing has been raised yet");
          p.status = "running";
          return this.put(ctx, "project", projectId, p);
        }
        /** Money leaves escrow only when the government or an NGO confirms the work, never on Hygeia's word alone. */
        async AttestMilestone(ctx, projectId, index) {
          const c = this.caller(ctx);
          need(c.msp === "GovernmentMSP" && c.role === "authority" || c.msp === "NgoMSP" && c.role === "provider", "Only the government or an NGO can confirm a milestone");
          const p = await this.must(ctx, "project", projectId);
          need(p.status === "running", `Project is ${p.status}`);
          const i = int(index, "milestone", 0, p.milestones.length - 1);
          const m = p.milestones[i];
          need(!m.attestedBy, "Milestone is already confirmed");
          need(p.milestones.slice(0, i).every((x) => x.attestedBy), "Confirm the earlier milestones first");
          m.attestedBy = c.id;
          const last = i === p.milestones.length - 1;
          const amount = last ? p.raised - p.released : Math.floor(p.raised * m.percent / 100);
          p.released += amount;
          if (last) p.status = "completed";
          const b = await this.wallet(ctx, p.beneficiary);
          b.balance += amount;
          await this.put(ctx, "wallet", p.beneficiary, b);
          return this.put(ctx, "project", projectId, p);
        }
        async CancelProject(ctx, projectId) {
          this.operator(ctx);
          const p = await this.must(ctx, "project", projectId);
          need(p.status === "funding" || p.status === "funded", `Project is ${p.status}`);
          p.status = "cancelled";
          return this.put(ctx, "project", projectId, p);
        }
        async ClaimRefund(ctx, projectId) {
          const id = this.investor(ctx);
          const p = await this.must(ctx, "project", projectId);
          need(p.status === "cancelled", "Project was not cancelled");
          const s = await this.must(ctx, "share", [projectId, id]);
          need(s.amount > 0, "Already refunded");
          const w = await this.wallet(ctx, id);
          w.balance += s.amount;
          p.raised -= s.amount;
          const refunded = s.amount / UNIT;
          s.amount = 0;
          await this.put(ctx, "wallet", id, w);
          await this.put(ctx, "project", projectId, p);
          await this.put(ctx, "share", [projectId, id], s);
          return { projectId, refunded };
        }
        // ---------- staking ----------
        accrue(w, pool) {
          w.rewards += Math.floor(w.staked / UNIT * (pool.index - w.rewardIndex) / SCALE);
          w.rewardIndex = pool.index;
        }
        async Stake(ctx, tokens) {
          const id = this.investor(ctx);
          const n = int(tokens, "tokens") * UNIT;
          const w = await this.wallet(ctx, id);
          need(w.balance >= n, "Not enough HYGA");
          const pool = await this.must(ctx, "pool", "staking");
          this.accrue(w, pool);
          w.balance -= n;
          w.staked += n;
          pool.staked += n;
          await this.put(ctx, "pool", "staking", pool);
          await this.put(ctx, "wallet", id, w);
          return { staked: w.staked / UNIT };
        }
        async Unstake(ctx, tokens) {
          const id = this.investor(ctx);
          const n = int(tokens, "tokens") * UNIT;
          const w = await this.wallet(ctx, id);
          need(w.staked >= n, "Not that much staked");
          need(!w.lockedUntil || w.lockedUntil <= this.now(ctx), `Stake is locked until ${w.lockedUntil} because it was used to vote`);
          const pool = await this.must(ctx, "pool", "staking");
          this.accrue(w, pool);
          w.staked -= n;
          w.balance += n;
          pool.staked -= n;
          await this.put(ctx, "pool", "staking", pool);
          await this.put(ctx, "wallet", id, w);
          return { staked: w.staked / UNIT };
        }
        /** Rewards come out of commission already earned. No new tokens are minted, so supply stays constant. */
        async DistributeRewards(ctx, tokens) {
          this.operator(ctx);
          const n = int(tokens, "tokens") * UNIT;
          const pool = await this.must(ctx, "pool", "staking");
          need(pool.staked > 0, "Nobody is staking");
          const earned = (await this.list(ctx, "fee")).reduce((s, f) => s + f.amount, 0);
          need(earned - pool.paidIn >= n, "Not enough commission has been collected");
          pool.paidIn += n;
          pool.index += Math.floor(n * SCALE / (pool.staked / UNIT));
          return this.put(ctx, "pool", "staking", pool);
        }
        async ClaimRewards(ctx) {
          const id = this.investor(ctx);
          const w = await this.wallet(ctx, id);
          const pool = await this.must(ctx, "pool", "staking");
          this.accrue(w, pool);
          const claimed = w.rewards;
          need(claimed > 0, "No rewards to claim");
          w.balance += claimed;
          w.rewards = 0;
          pool.claimed += claimed;
          await this.put(ctx, "pool", "staking", pool);
          await this.put(ctx, "wallet", id, w);
          return { claimed: claimed / UNIT };
        }
        // ---------- voting ----------
        async CreateProposal(ctx, proposalId, json) {
          this.operator(ctx);
          const p = parse(json, "proposal");
          const closesAt = text(p.closesAt, "closesAt", 30);
          need(!Number.isNaN(Date.parse(closesAt)) && new Date(closesAt).toISOString() === closesAt, "closesAt must be an ISO time");
          need(closesAt > this.now(ctx), "closesAt must be in the future");
          return this.create(ctx, "proposal", ident(proposalId), { id: proposalId, question: text(p.question, "question"), closesAt });
        }
        async Vote(ctx, proposalId, choice) {
          const id = this.investor(ctx);
          need(["yes", "no"].includes(choice), "choice must be yes or no");
          const p = await this.must(ctx, "proposal", proposalId);
          need(this.now(ctx) < p.closesAt, "Voting has closed");
          const w = await this.wallet(ctx, id);
          need(w.staked > 0, "Voting power comes from staked HYGA");
          if (!w.lockedUntil || w.lockedUntil < p.closesAt) w.lockedUntil = p.closesAt;
          await this.put(ctx, "wallet", id, w);
          return this.create(ctx, "vote", [proposalId, id], { proposalId, walletId: id, choice, weight: w.staked });
        }
        // ---------- reading ----------
        async Snapshot(ctx) {
          const out = {};
          for (const t of ["pool", "wallet", "project", "share", "proposal", "vote", "fee"]) out[t] = await this.list(ctx, t);
          out.audit = this.audit(out);
          return out;
        }
        /** Every token must be somewhere: sale pool + wallets + stakes + project escrow + commission account. */
        audit(s) {
          const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
          const sale = s.pool.find((p) => p.id === "sale");
          const staking = s.pool.find((p) => p.id === "staking");
          if (!sale) return null;
          const parts = {
            unsold: sale.remaining,
            wallets: sum(s.wallet, (w) => w.balance),
            staked: sum(s.wallet, (w) => w.staked),
            escrow: sum(s.project, (p) => p.raised - p.released),
            commission: sum(s.fee, (f) => f.amount) - staking.claimed
          };
          const total = Object.values(parts).reduce((a, b) => a + b, 0);
          return { ...parts, total, expected: SUPPLY, balanced: total === SUPPLY };
        }
        async Read(ctx, type, id) {
          return this.must(ctx, type, id.split("/"));
        }
        async History(ctx, type, id) {
          return this.historyOf(ctx, type, id.split("/"));
        }
      };
      module.exports = InvestContract;
      Object.assign(module.exports, { UNIT, SUPPLY });
    }
  });

  // simulator/network.js
  var require_network = __commonJS({
    "simulator/network.js"(exports, module) {
      "use strict";
      init_buffer();
      var { sha256, hex } = require_sha256();
      var { USERS, ORGS, PRIVATE_ENDORSERS } = require_users();
      var Relief = require_relief();
      var Invest = require_invest();
      var COLLECTIONS = {
        residentIdentity: { members: ["GovernmentMSP"], endorse: ["GovernmentMSP"] },
        residentMedical: { members: ["MedicalMSP"], endorse: ["MedicalMSP"] },
        rescueLocation: { members: ["TelecomMSP", "GovernmentMSP", "NgoMSP"], endorse: ["TelecomMSP"] }
      };
      var SEP = "\0";
      var enc = (s) => import_buffer.Buffer.from(s, "utf8");
      function iterator(rows) {
        let i = 0;
        return { async next() {
          return i < rows.length ? { done: false, value: rows[i++] } : { done: true };
        }, async close() {
        } };
      }
      var Channel = class {
        constructor(name, contract) {
          this.name = name;
          this.contract = contract;
          this.orgs = ORGS.filter((o) => o.channels.includes(name)).map((o) => o.msp);
          this.state = /* @__PURE__ */ new Map();
          this.keyPolicy = /* @__PURE__ */ new Map();
          this.history = /* @__PURE__ */ new Map();
          this.priv = {};
          this.blocks = [];
          for (const c of Object.keys(COLLECTIONS)) this.priv[c] = /* @__PURE__ */ new Map();
        }
      };
      var SimulatedNetwork2 = class {
        constructor() {
          this.mode = "simulator";
          this.users = new Map(USERS.map((u) => [u.id, u]));
          this.channels = { relief: new Channel("relief", new Relief()), invest: new Channel("invest", new Invest()) };
          this.nodes = [];
          for (const o of ORGS) for (let i = 0; i < o.peers; i++) this.nodes.push({ id: `${o.name.toLowerCase()}-peer${i}`, kind: "peer", msp: o.msp, org: o.name, up: true, channels: i ? ["relief"] : o.channels });
          for (const o of ["Government", "Telecom", "NGO"]) this.nodes.push({ id: `${o.toLowerCase()}-orderer`, kind: "orderer", org: o, up: true, channels: ["relief", "invest"] });
          this.seq = 0;
          this.queue = Promise.resolve();
        }
        liveOrgs(ch) {
          return ch.orgs.filter((m) => this.nodes.some((n) => n.kind === "peer" && n.msp === m && n.up && n.channels.includes(ch.name)));
        }
        async setNode(id, up) {
          this.nodes.find((n) => n.id === id).up = up;
        }
        context(ch, user, args, transient, txId, time) {
          const w = { puts: /* @__PURE__ */ new Map(), policies: /* @__PURE__ */ new Map(), priv: [], event: null, txId };
          const visible = (c, msps) => msps.some((m) => COLLECTIONS[c].members.includes(m));
          const executing = PRIVATE_ENDORSERS[args.fn] || (args.readOnly ? [user.msp] : ch.orgs);
          const stub = {
            getTxID: () => txId,
            getTxTimestamp: () => ({ seconds: Math.floor(time / 1e3), nanos: time % 1e3 * 1e6 }),
            getTransient: () => new Map(Object.entries(transient || {}).map(([k, v]) => [k, enc(JSON.stringify(v))])),
            createCompositeKey: (t, a) => SEP + t + SEP + a.join(SEP) + SEP,
            getState: async (k) => ch.state.has(k) ? enc(ch.state.get(k)) : import_buffer.Buffer.alloc(0),
            putState: async (k, v) => {
              w.puts.set(k, import_buffer.Buffer.from(v).toString("utf8"));
            },
            setStateValidationParameter: async (k, p) => {
              w.policies.set(k, p);
            },
            getStateByPartialCompositeKey: async (t, a) => {
              const prefix = SEP + t + SEP + a.map((x) => x + SEP).join("");
              return iterator([...ch.state.keys()].filter((k) => k.startsWith(prefix)).sort().map((k) => ({ key: k, value: enc(ch.state.get(k)) })));
            },
            getHistoryForKey: async (k) => iterator((ch.history.get(k) || []).map((h) => ({ txId: h.txId, isDelete: false, value: enc(h.value), timestamp: { seconds: Math.floor(h.time / 1e3), nanos: h.time % 1e3 * 1e6 } }))),
            setEvent: (name, payload) => {
              w.event = { name, payload: JSON.parse(import_buffer.Buffer.from(payload).toString("utf8")) };
            },
            putPrivateData: async (c, k, v) => {
              w.priv.push({ c, k, v: import_buffer.Buffer.from(v).toString("utf8") });
            },
            purgePrivateData: async (c, k) => {
              w.priv.push({ c, k, purge: true });
            },
            getPrivateData: async (c, k) => {
              if (!visible(c, executing)) throw new Error(`This organisation's node does not hold ${c}`);
              const r = ch.priv[c].get(k);
              return r && r.value ? enc(r.value) : import_buffer.Buffer.alloc(0);
            },
            getPrivateDataHash: async (c, k) => {
              const r = ch.priv[c].get(k);
              return r && !r.purged ? import_buffer.Buffer.from(r.hash) : import_buffer.Buffer.alloc(0);
            },
            getPrivateDataByRange: async (c) => {
              if (!visible(c, executing)) throw new Error(`This organisation's node does not hold ${c}`);
              return iterator([...ch.priv[c]].filter(([, r]) => r.value).map(([k, r]) => ({ key: k, value: enc(r.value) })));
            }
          };
          const attrs = { "hygeia.role": user.role, "hygeia.id": user.id };
          return { ctx: { stub, clientIdentity: { getMSPID: () => user.msp, getAttributeValue: (n) => attrs[n] ?? null } }, w };
        }
        async call(ch, user, fn, args, transient, readOnly, txId, time) {
          const proto = Object.getPrototypeOf(ch.contract);
          if (!/^[A-Z]/.test(fn) || !Object.prototype.hasOwnProperty.call(proto, fn)) throw new Error(`Unknown function ${fn}`);
          const { ctx, w } = this.context(ch, user, { fn, readOnly }, transient, txId, time);
          const result = await ch.contract[fn](ctx, ...args.map(String));
          return { result: result === void 0 ? null : JSON.parse(JSON.stringify(result)), w };
        }
        evaluate(userId, channel, fn, args = []) {
          const user = this.users.get(userId);
          return this.call(this.channels[channel], user, fn, args, null, true, "query", Date.now()).then((r) => r.result);
        }
        submit(userId, channel, fn, args = [], transient = null) {
          const job = this.queue.then(() => this.doSubmit(userId, channel, fn, args, transient));
          this.queue = job.catch(() => {
          });
          return job;
        }
        async doSubmit(userId, channel, fn, args, transient) {
          const ch = this.channels[channel];
          const user = this.users.get(userId);
          const time = Date.now();
          const txId = hex(sha256(`${++this.seq}:${userId}:${fn}:${time}`));
          const live = this.liveOrgs(ch);
          if (!live.length) throw new Error("No node is reachable");
          const { result, w } = await this.call(ch, user, fn, args, transient, false, txId, time);
          const required = /* @__PURE__ */ new Set();
          let endorsers;
          if (w.priv.length && !w.puts.size) {
            w.priv.forEach((p) => COLLECTIONS[p.c].endorse.forEach((m) => required.add(m)));
            endorsers = [...required];
          } else {
            const majority = Math.floor(ch.orgs.length / 2) + 1;
            for (const k of w.puts.keys()) if (ch.keyPolicy.has(k)) required.add(ch.keyPolicy.get(k));
            endorsers = [.../* @__PURE__ */ new Set([...required, user.msp, ...live])].filter((m) => live.includes(m)).slice(0, Math.max(majority, required.size));
            if (endorsers.length < majority) throw new Error(`Not enough organisations are online to endorse this (${live.length} of ${ch.orgs.length}, ${majority} needed)`);
          }
          for (const m of required) if (!live.includes(m)) throw new Error(`${ORGS.find((o) => o.msp === m).name} must endorse this, and its nodes are offline`);
          if (this.nodes.filter((n) => n.kind === "orderer" && n.up).length < 2) throw new Error("The ordering service has lost its majority, so no new blocks can be made");
          for (const [k, v] of w.puts) {
            ch.state.set(k, v);
            if (!ch.history.has(k)) ch.history.set(k, []);
            ch.history.get(k).push({ txId, time, value: v });
          }
          for (const [k, p] of w.policies) ch.keyPolicy.set(k, p);
          for (const p of w.priv) {
            const hash = p.purge ? null : sha256(p.v);
            ch.priv[p.c].set(p.k, p.purge ? { purged: true } : { value: p.v, hash });
          }
          const prev = ch.blocks[ch.blocks.length - 1];
          const tx = {
            txId,
            fn,
            args: args.map(String),
            by: userId,
            msp: user.msp,
            endorsers,
            valid: true,
            at: new Date(time).toISOString(),
            privateHashes: w.priv.map((p) => ({ collection: p.c, hash: p.purge ? "purged" : hex(sha256(p.v)) }))
          };
          const number = ch.blocks.length;
          const previousHash = prev ? prev.hash : "0".repeat(64);
          const dataHash = hex(sha256(JSON.stringify([tx])));
          ch.blocks.push({ number, previousHash, dataHash, hash: hex(sha256(`${number}|${previousHash}|${dataHash}`)), txs: [tx] });
          return result;
        }
        async blocks(channel) {
          return this.channels[channel].blocks;
        }
        async status() {
          return { mode: this.mode, nodes: this.nodes.map((n) => ({ ...n })) };
        }
      };
      function firstBroken2(blocks) {
        let prev = "0".repeat(64);
        for (const b of blocks) {
          const data = hex(sha256(JSON.stringify(b.txs)));
          if (b.previousHash !== prev || b.dataHash !== data || b.hash !== hex(sha256(`${b.number}|${prev}|${data}`))) return b.number;
          prev = b.hash;
        }
        return null;
      }
      module.exports = { SimulatedNetwork: SimulatedNetwork2, firstBroken: firstBroken2, COLLECTIONS };
    }
  });

  // scenario/flood.js
  var require_flood = __commonJS({
    "scenario/flood.js"(exports, module) {
      "use strict";
      init_buffer();
      var D = "flood-01";
      var j = JSON.stringify;
      var chf = (n) => Math.round(n * 100);
      function salt() {
        const b = new Uint8Array(16);
        globalThis.crypto.getRandomValues(b);
        return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
      }
      function fakeAhv(seed) {
        const d = "756" + String(seed).padStart(9, "0");
        const s = [...d].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
        return d + (10 - s % 10) % 10;
      }
      var PROVIDERS = {
        alpnet: { name: "AlpNet Telecom", zone: "zug" },
        "school-hall": { name: "School Hall Cham", zone: "cham", beds: 120, services: ["food", "family", "pets"] },
        "sports-centre": { name: "Sports Centre Baar", zone: "baar", beds: 200, services: ["food", "medical", "accessible", "family"] },
        "central-kitchen": { name: "Central Kitchen", zone: "steinhausen" },
        "valley-clinic": { name: "Valley Clinic", zone: "baar", staff: 24 },
        "lake-coaches": { name: "Lake Coaches", zone: "zug", seats: 50, vehicle: "Coach", covers: ["zug", "baar", "cham", "steinhausen"] },
        "relief-corps": { name: "Relief Corps", zone: "menzingen" }
      };
      var RESIDENTS = {
        "resident-01": { name: "Nora Muster", birthDate: "1984-03-12", zone: "zug", ahv: fakeAhv(123456781), medical: "Insulin-dependent diabetes" },
        "resident-02": { name: "Luca Beispiel", birthDate: "1951-11-02", zone: "zug", ahv: fakeAhv(223456782), medical: "Uses a wheelchair" },
        "resident-03": { name: "Mia Exempel", birthDate: "1998-07-25", zone: "unteraegeri", ahv: fakeAhv(323456783), medical: "None" }
      };
      var STEPS = [
        {
          phase: "Before",
          title: "Service providers join the network",
          text: "Seven organisations apply under their own certificates. The cantonal authority approves each one.",
          async run(net) {
            for (const [id, p] of Object.entries(PROVIDERS)) {
              await net.submit(id, "relief", "ApplyProvider", [id, j(p)]);
              await net.submit("canton-zug", "relief", "DecideProvider", [id, "approved"]);
            }
          }
        },
        {
          phase: "Before",
          title: "Residents register securely",
          text: "Name, birth date and AHV number go to government nodes only, medical needs to medical nodes only. Every other organisation holds just a salted hash.",
          async run(net) {
            for (const [id, r] of Object.entries(RESIDENTS)) {
              await net.submit(id, "relief", "SubmitIdentity", [id], { identity: { name: r.name, birthDate: r.birthDate, ahv: r.ahv, salt: salt() } });
              await net.submit(id, "relief", "SubmitMedical", [id], { medical: { needs: r.medical, salt: salt() } });
              await net.submit(id, "relief", "ApplyResident", [id, r.zone]);
              const c = await net.evaluate("canton-zug", "relief", "CheckIdentity", [id]);
              if (!c.ahvValid || c.duplicates.length) throw new Error("Identity check failed");
              await net.submit("canton-zug", "relief", "DecideResident", [id, "approved"]);
            }
          }
        },
        {
          phase: "Before",
          title: "Suppliers publish their stock",
          text: "Food and medicine become visible to every organisation. Medical lots carry a lot number and an expiry date.",
          async run(net) {
            await net.submit("central-kitchen", "relief", "PublishStock", ["meals", j({ item: "Hot meals", unit: "meals", quantity: 5e3, unitPriceRappen: chf(8.5) })]);
            await net.submit("central-kitchen", "relief", "PublishStock", ["water", j({ item: "Drinking water", unit: "litres", quantity: 2e4, unitPriceRappen: chf(0.6) })]);
            await net.submit("valley-clinic", "relief", "PublishStock", ["insulin", j({ item: "Insulin pens", unit: "pens", quantity: 300, unitPriceRappen: chf(14), lot: "INS-2291", expires: "2030-12-31" })]);
          }
        },
        {
          phase: "During",
          title: "The government declares the disaster",
          text: "A flood is declared with a CHF 500,000 budget. Agreements are signed with four providers. The clinic has none yet, on purpose.",
          async run(net) {
            await net.submit("canton-zug", "relief", "DeclareDisaster", [D, j({ name: "Lake flood exercise", kind: "flood", budgetRappen: chf(5e5), zones: { zug: "high", baar: "low", cham: "low", steinhausen: "elevated", unteraegeri: "high", menzingen: "low" } })]);
            await net.submit("canton-zug", "relief", "PublishAlert", ["alert-01", j({ disasterId: D, zone: "zug", message: "Leave the lakeside now. Shelters are open in Baar and Cham.", source: "Cantonal authority" })]);
            await net.submit("canton-zug", "relief", "CreateAgreement", [D, "central-kitchen", j({ capRappen: chf(6e4) })]);
            await net.submit("canton-zug", "relief", "CreateAgreement", [D, "sports-centre", j({ capRappen: chf(8e4), perPersonRappen: chf(65) })]);
            await net.submit("canton-zug", "relief", "CreateAgreement", [D, "school-hall", j({ capRappen: chf(5e4), perPersonRappen: chf(65) })]);
            await net.submit("canton-zug", "relief", "CreateAgreement", [D, "lake-coaches", j({ capRappen: chf(2e4), perPersonRappen: chf(12) })]);
          }
        },
        {
          phase: "During",
          title: "A resident is matched to a shelter",
          text: "Resident 02 needs an accessible place for two. The contract rules out shelters that are unsafe, full or unsuitable, and reserves the best match.",
          async run(net) {
            await net.submit("resident-02", "relief", "RequestShelter", ["sr-01", j({ disasterId: D, residentId: "resident-02", zone: "zug", people: 2, needs: ["accessible"] })]);
            const m = await net.evaluate("resident-02", "relief", "MatchShelters", ["sr-01"]);
            if (!m.length) throw new Error("No shelter matched");
            await net.submit("resident-02", "relief", "ReserveShelter", ["sr-01", m[0].id]);
          }
        },
        {
          phase: "During",
          title: "A coach brings them in, and payment follows",
          text: "The shelter, not the coach company, confirms the drop-off. It then validates the arrival. Both confirmations release payment automatically.",
          async run(net) {
            await net.submit("resident-02", "relief", "RequestTransport", ["trip-01", j({ shelterRequestId: "sr-01" })]);
            await net.submit("lake-coaches", "relief", "AcceptTrip", ["trip-01"]);
            await net.submit("sports-centre", "relief", "ConfirmDropOff", ["trip-01"]);
            await net.submit("sports-centre", "relief", "ConfirmArrival", ["sr-01"]);
          }
        },
        {
          phase: "During",
          title: "Food arrives, but short",
          text: "The shelter orders 400 meals and an NGO counts 380 on delivery. Stock is corrected, and the kitchen is paid for 380.",
          async run(net) {
            await net.submit("sports-centre", "relief", "OrderSupplies", ["ord-01", j({ disasterId: D, stockId: "meals", quantity: 400 })]);
            await net.submit("central-kitchen", "relief", "DispatchOrder", ["ord-01", "lake-coaches"]);
            await net.submit("relief-corps", "relief", "ValidateReceipt", ["ord-01", "380"]);
          }
        },
        {
          phase: "During",
          title: "Medicine without an agreement",
          text: "Insulin is delivered, but the clinic has no agreement. The payment waits for the government, which approves it by hand. Both steps stay on the ledger.",
          async run(net) {
            await net.submit("sports-centre", "relief", "OrderSupplies", ["ord-02", j({ disasterId: D, stockId: "insulin", quantity: 40 })]);
            await net.submit("valley-clinic", "relief", "DispatchOrder", ["ord-02", ""]);
            await net.submit("relief-corps", "relief", "ValidateReceipt", ["ord-02", "40"]);
            await net.submit("canton-zug", "relief", "DecideFunding", ["PAY-order-ord-02", "released"]);
          }
        },
        {
          phase: "During",
          title: "A missing person is found",
          text: "Resident 03 is reported missing. The telecom provider places the phone in a high-risk zone, so the case becomes a rescue. Exact coordinates reach only telecom, government and NGO nodes.",
          async run(net) {
            await net.submit("resident-01", "relief", "ReportMissing", ["mis-01", j({ disasterId: D, residentId: "resident-03" })]);
            await net.submit("alpnet", "relief", "SubmitLocation", ["mis-01"], { location: { lat: 47.1378, lon: 8.5853, salt: salt() } });
            await net.submit("alpnet", "relief", "LocateMissing", ["resident-03", "mis-01", "unteraegeri"]);
            await net.submit("relief-corps", "relief", "StartRescue", ["resident-03", "mis-01"]);
            await net.submit("relief-corps", "relief", "CompleteRescue", ["resident-03", "mis-01", "Brought to safety by boat"]);
          }
        },
        {
          phase: "During",
          title: "A rumour is checked before it spreads",
          text: "Two social media posts come in. They stay marked unverified until a second organisation checks them. One is confirmed, one is false.",
          async run(net) {
            await net.submit("resident-01", "relief", "SubmitReport", ["rep-01", j({ disasterId: D, zone: "steinhausen", message: "The underpass at the station is flooded.", source: "Social media" })]);
            await net.submit("resident-01", "relief", "SubmitReport", ["rep-02", j({ disasterId: D, zone: "baar", message: "Tap water in Baar is poisoned.", source: "Social media" })]);
            await net.submit("alpnet", "relief", "ValidateReport", ["rep-01", "verified"]);
            await net.submit("relief-corps", "relief", "ValidateReport", ["rep-02", "false"]);
          }
        },
        {
          phase: "After",
          title: "Investors fund the reconstruction",
          text: "On a separate channel, two investors buy HYGA and fund a flood barrier. Hygeia takes its 10% commission. Money leaves escrow only when the government or an NGO confirms a milestone.",
          async run(net) {
            await net.submit("hygeia-operator", "invest", "InitToken", []);
            await net.submit("hygeia-operator", "invest", "RecordPurchase", ["investor-a", "1000000"]);
            await net.submit("hygeia-operator", "invest", "RecordPurchase", ["investor-b", "500000"]);
            await net.submit("hygeia-operator", "invest", "CreateProject", ["barrier", j({ name: "Mobile flood barrier", kind: "prevention", goalTokens: 9e5, beneficiary: "barrier-builder", milestones: [{ name: "Design approved", percent: 30 }, { name: "Barrier installed", percent: 70 }] })]);
            await net.submit("investor-a", "invest", "FundProject", ["barrier", "700000"]);
            await net.submit("investor-b", "invest", "FundProject", ["barrier", "300000"]);
            await net.submit("hygeia-operator", "invest", "StartProject", ["barrier"]);
            await net.submit("canton-zug", "invest", "AttestMilestone", ["barrier", "0"]);
          }
        },
        {
          phase: "After",
          title: "Token holders stake, earn and vote",
          text: "Both investors stake. Rewards come from commission already collected, so the supply stays at 720 million. Stake then gives voting power.",
          async run(net) {
            await net.submit("investor-a", "invest", "Stake", ["150000"]);
            await net.submit("investor-b", "invest", "Stake", ["50000"]);
            await net.submit("hygeia-operator", "invest", "DistributeRewards", ["20000"]);
            await net.submit("investor-a", "invest", "ClaimRewards", []);
            await net.submit("hygeia-operator", "invest", "CreateProposal", ["prop-01", j({ question: "Fund a second barrier next year?", closesAt: "2099-12-31T00:00:00.000Z" })]);
            await net.submit("investor-a", "invest", "Vote", ["prop-01", "yes"]);
            await net.submit("investor-b", "invest", "Vote", ["prop-01", "no"]);
          }
        }
      ];
      module.exports = { STEPS, PROVIDERS, RESIDENTS, DISASTER: D, salt, fakeAhv };
    }
  });

  // bench/results.json
  var require_results = __commonJS({
    "bench/results.json"(exports, module) {
      module.exports = {
        measuredAt: "2026-12-25T03:09:29.155Z",
        seconds: 15,
        machine: {
          cpus: 2,
          memoryGb: 8
        },
        network: {
          peers: 9,
          orderers: 3,
          fabric: "2.5.12",
          blockTimeoutMs: 300
        },
        results: [
          {
            name: "Independent transactions",
            kind: "write",
            clients: 1,
            perSecond: 2.9,
            p50: 347,
            p95: 366,
            completed: 44,
            errors: 0,
            retries: 0
          },
          {
            name: "Independent transactions",
            kind: "write",
            clients: 10,
            perSecond: 19.9,
            p50: 504,
            p95: 578,
            completed: 300,
            errors: 0,
            retries: 0
          },
          {
            name: "Independent transactions",
            kind: "write",
            clients: 25,
            perSecond: 34.1,
            p50: 721,
            p95: 944,
            completed: 525,
            errors: 0,
            retries: 0
          },
          {
            name: "Independent transactions",
            kind: "write",
            clients: 50,
            perSecond: 39.7,
            p50: 1220,
            p95: 1750,
            completed: 621,
            errors: 0,
            retries: 0
          },
          {
            name: "Independent transactions",
            kind: "write",
            clients: 100,
            perSecond: 44.1,
            p50: 2165,
            p95: 3106,
            completed: 705,
            errors: 0,
            retries: 0
          },
          {
            name: "Many sites order the same stock",
            kind: "orders",
            clients: 10,
            perSecond: 19.5,
            p50: 515,
            p95: 559,
            completed: 300,
            errors: 0,
            retries: 0
          },
          {
            name: "Many sites order the same stock",
            kind: "orders",
            clients: 50,
            perSecond: 39.9,
            p50: 1235,
            p95: 1628,
            completed: 615,
            errors: 0,
            retries: 0
          },
          {
            name: "One supplier dispatches in parallel",
            kind: "dispatch",
            clients: 1,
            perSecond: 2.9,
            p50: 341,
            p95: 356,
            completed: 44,
            errors: 0,
            retries: 0
          },
          {
            name: "One supplier dispatches in parallel",
            kind: "dispatch",
            clients: 5,
            perSecond: 2.5,
            p50: 369,
            p95: 15666,
            completed: 45,
            errors: 0,
            retries: 79
          },
          {
            name: "One supplier dispatches in parallel",
            kind: "dispatch",
            clients: 10,
            perSecond: 2.4,
            p50: 416,
            p95: 18259,
            completed: 48,
            errors: 0,
            retries: 178
          },
          {
            name: "Reads",
            kind: "read",
            clients: 10,
            perSecond: 445.7,
            p50: 20,
            p95: 42,
            completed: 6689,
            errors: 0,
            retries: 0
          },
          {
            name: "Reads",
            kind: "read",
            clients: 50,
            perSecond: 647.3,
            p50: 75,
            p95: 123,
            completed: 9715,
            errors: 0,
            retries: 0
          }
        ]
      };
    }
  });

  // web/src/engine.js
  init_buffer();
  var { SimulatedNetwork, firstBroken } = require_network();
  var flood = require_flood();
  var users = require_users();
  var bench = require_results();
  globalThis.Hygeia = { SimulatedNetwork, firstBroken, bench, ...flood, ...users };
})();
/*! Bundled license information:

ieee754/index.js:
  (*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> *)

buffer/index.js:
  (*!
   * The buffer module from node.js, for the browser.
   *
   * @author   Feross Aboukhadijeh <https://feross.org>
   * @license  MIT
   *)
*/

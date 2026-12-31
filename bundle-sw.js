(() => {
  var __defProp = Object.defineProperty;
  var __typeError = (msg) => {
    throw TypeError(msg);
  };
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
  var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
  var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
  var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

  // node_modules/lzma1/lib/lz-window.js
  var LzOutWindow = class {
    constructor(writer = null, windowSize = 4096) {
      __publicField(this, "buffer", null);
      __publicField(this, "pos", 0);
      __publicField(this, "streamPos", 0);
      __publicField(this, "stream", null);
      __publicField(this, "windowSize", 0);
      // Private Go-style properties
      __publicField(this, "w", null);
      __publicField(this, "buf");
      this.w = writer;
      this.stream = writer;
      this.windowSize = windowSize;
      this.buf = new Uint8Array(windowSize);
      this.buffer = this.buf;
      this.pos = 0;
      this.streamPos = 0;
    }
    /**
     * Copy a block of data from a previous position (LZ77-style)
     */
    copyBlock(distance, length) {
      if (!this.buffer)
        return;
      for (let i2 = 0; i2 < length; i2++) {
        let sourcePos = this.pos - distance - 1;
        if (sourcePos < 0) {
          sourcePos += this.windowSize;
        }
        const byte = this.buffer[sourcePos];
        this.putByte(byte);
      }
    }
    /**
     * Put a single byte into the window
     */
    putByte(byte) {
      if (!this.buffer)
        return;
      this.buffer[this.pos] = byte;
      this.pos++;
      this.streamPos++;
      if (this.pos >= this.windowSize) {
        this.flush();
      }
    }
    /**
     * Get a byte from a relative position
     */
    getByte(relativePos) {
      if (!this.buffer)
        return 0;
      let pos = this.pos + relativePos;
      if (pos < 0) {
        pos += this.windowSize;
      } else if (pos >= this.windowSize) {
        pos -= this.windowSize;
      }
      return this.buffer[pos];
    }
    /**
     * Flush buffered data to output writer
     */
    flush() {
      if (this.w && this.buffer && this.pos > 0) {
        this.w.writeBytes(this.buffer, 0, this.pos);
        this.pos = 0;
      }
    }
    /**
     * Check if the window is empty
     */
    isEmpty() {
      return this.streamPos === 0;
    }
    /**
     * Reset the window
     */
    reset() {
      this.pos = 0;
      this.streamPos = 0;
      if (this.buffer) {
        this.buffer.fill(0);
      }
    }
  };

  // node_modules/lzma1/lib/range-decoder.js
  var RangeDecoder = class {
    constructor() {
      __publicField(this, "stream", null);
      __publicField(this, "code", 0);
      __publicField(this, "rrange", 0);
    }
    /**
     * Set input stream for decoding
     */
    setStream(stream) {
      this.stream = stream;
    }
    /**
     * Initialize range decoder
     */
    init() {
      this.code = 0;
      this.rrange = -1;
      for (let i2 = 0; i2 < 5; ++i2) {
        this.code = this.code << 8 | this.readFromStream();
      }
    }
    /**
     * Decode a single bit using probability model
     */
    decodeBit(probs, index) {
      let newBound, prob = probs[index];
      newBound = (this.rrange >>> 11) * prob;
      if ((this.code ^ -2147483648) < (newBound ^ -2147483648)) {
        this.rrange = newBound;
        probs[index] = prob + (2048 - prob >>> 5);
        if (!(this.rrange & -16777216)) {
          this.code = this.code << 8 | this.readFromStream();
          this.rrange <<= 8;
        }
        return 0;
      } else {
        this.rrange -= newBound;
        this.code -= newBound;
        probs[index] = prob - (prob >>> 5);
        if (!(this.rrange & -16777216)) {
          this.code = this.code << 8 | this.readFromStream();
          this.rrange <<= 8;
        }
        return 1;
      }
    }
    /**
     * Decode direct bits (without probability model)
     */
    decodeDirectBits(numTotalBits) {
      let result = 0;
      for (let i2 = numTotalBits; i2 != 0; i2 -= 1) {
        this.rrange >>>= 1;
        let t = this.code - this.rrange >>> 31;
        this.code -= this.rrange & t - 1;
        result = result << 1 | 1 - t;
        if (!(this.rrange & -16777216)) {
          this.code = this.code << 8 | this.readFromStream();
          this.rrange <<= 8;
        }
      }
      return result;
    }
    /**
     * Get current code value (for compatibility)
     */
    get currentCode() {
      return this.code;
    }
    /**
     * Get current range value (for compatibility)
     */
    get currentRange() {
      return this.rrange;
    }
    /**
     * Read a single byte from the input stream
     */
    readFromStream() {
      if (!this.stream) {
        return 0;
      }
      return this.stream.readByte();
    }
  };

  // node_modules/lzma1/lib/utils.js
  var INFINITY_PRICE = 268435455;
  var _MAX_UINT32 = 4294967295;
  var DICTIONARY_SIZE_THRESHOLD = 1073741823;
  var kTopValue = 1 << 24;
  var kNumBitModelTotalBits = 11;
  var kBitModelTotal = 1 << kNumBitModelTotalBits;
  var MATCH_DECODERS_SIZE = 192;
  var REP_DECODERS_SIZE = 12;
  var POS_DECODERS_SIZE = 114;
  var LITERAL_DECODER_SIZE = 768;
  var DEFAULT_WINDOW_SIZE = 4096;
  var CHOICE_ARRAY_SIZE = 2;
  var CRC32_TABLE = [
    0,
    1996959894,
    3993919788,
    2567524794,
    124634137,
    1886057615,
    3915621685,
    2657392035,
    249268274,
    2044508324,
    3772115230,
    2547177864,
    162941995,
    2125561021,
    3887607047,
    2428444049,
    498536548,
    1789927666,
    4089016648,
    2227061214,
    450548861,
    1843258603,
    4107580753,
    2211677639,
    325883990,
    1684777152,
    4251122042,
    2321926636,
    335633487,
    1661365465,
    4195302755,
    2366115317,
    997073096,
    1281953886,
    3579855332,
    2724688242,
    1006888145,
    1258607687,
    3524101629,
    2768942443,
    901097722,
    1119000684,
    3686517206,
    2898065728,
    853044451,
    1172266101,
    3705015759,
    2882616665,
    651767980,
    1373503546,
    3369554304,
    3218104598,
    565507253,
    1454621731,
    3485111705,
    3099436303,
    671266974,
    1594198024,
    3322730930,
    2970347812,
    795835527,
    1483230225,
    3244367275,
    3060149565,
    1994146192,
    31158534,
    2563907772,
    4023717930,
    1907459465,
    112637215,
    2680153253,
    3904427059,
    2013776290,
    251722036,
    2517215374,
    3775830040,
    2137656763,
    141376813,
    2439277719,
    3865271297,
    1802195444,
    476864866,
    2238001368,
    4066508878,
    1812370925,
    453092731,
    2181625025,
    4111451223,
    1706088902,
    314042704,
    2344532202,
    4240017532,
    1658658271,
    366619977,
    2362670323,
    4224994405,
    1303535960,
    984961486,
    2747007092,
    3569037538,
    1256170817,
    1037604311,
    2765210733,
    3554079995,
    1131014506,
    879679996,
    2909243462,
    3663771856,
    1141124467,
    855842277,
    2852801631,
    3708648649,
    1342533948,
    654459306,
    3188396048,
    3373015174,
    1466479909,
    544179635,
    3110523913,
    3462522015,
    1591671054,
    702138776,
    2966460450,
    3352799412,
    1504918807,
    783551873,
    3082640443,
    3233442989,
    3988292384,
    2596254646,
    62317068,
    1957810842,
    3939845945,
    2647816111,
    81470997,
    1943803523,
    3814918930,
    2489596804,
    225274430,
    2053790376,
    3826175755,
    2466906013,
    167816743,
    2097651377,
    4027552580,
    2265490386,
    503444072,
    1762050814,
    4150417245,
    2154129355,
    426522225,
    1852507879,
    4275313526,
    2312317920,
    282753626,
    1742555852,
    4189708143,
    2394877945,
    397917763,
    1622183637,
    3604390888,
    2714866558,
    953729732,
    1340076626,
    3518719985,
    2797360999,
    1068828381,
    1219638859,
    3624741850,
    2936675148,
    906185462,
    1090812512,
    3747672003,
    2825379669,
    829329135,
    1181335161,
    3412177804,
    3160834842,
    628085408,
    1382605366,
    3423369109,
    3138078467,
    570562233,
    1426400815,
    3317316542,
    2998733608,
    733239954,
    1555261956,
    3268935591,
    3050360625,
    752459403,
    1541320221,
    2607071920,
    3965973030,
    1969922972,
    40735498,
    2617837225,
    3943577151,
    1913087877,
    83908371,
    2512341634,
    3803740692,
    2075208622,
    213261112,
    2463272603,
    3855990285,
    2094854071,
    198958881,
    2262029012,
    4057260610,
    1759359992,
    534414190,
    2176718541,
    4139329115,
    1873836001,
    414664567,
    2282248934,
    4279200368,
    1711684554,
    285281116,
    2405801727,
    4167216745,
    1634467795,
    376229701,
    2685067896,
    3608007406,
    1308918612,
    956543938,
    2808555105,
    3495958263,
    1231636301,
    1047427035,
    2932959818,
    3654703836,
    1088359270,
    936918e3,
    2847714899,
    3736837829,
    1202900863,
    817233897,
    3183342108,
    3401237130,
    1404277552,
    615818150,
    3134207493,
    3453421203,
    1423857449,
    601450431,
    3009837614,
    3294710456,
    1567103746,
    711928724,
    3020668471,
    3272380065,
    1510334235,
    755167117
  ];
  var PROB_PRICES = createProbPrices();
  var G_FAST_POS = createFastPos();
  function initArray(len, value = 0) {
    const array = [];
    array[len - 1] = void 0;
    if (value !== 0) {
      for (let i2 = 0; i2 < len; i2++) {
        array[i2] = value;
      }
    }
    return array;
  }
  function getBitPrice(probability, bit) {
    return PROB_PRICES[((probability - bit ^ -bit) & 2047) >>> 2];
  }
  function initBitModels(probs) {
    for (let i2 = probs.length - 1; i2 >= 0; --i2) {
      probs[i2] = 1024;
    }
  }
  function getLenToPosState(len) {
    len -= 2;
    if (len < 4) {
      return len;
    }
    return 3;
  }
  var STATE_UPDATE_CHAR_TABLE = [0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 4, 5];
  function stateUpdateChar(index) {
    if (index >= 0 && index < STATE_UPDATE_CHAR_TABLE.length) {
      return STATE_UPDATE_CHAR_TABLE[index];
    }
    if (index < 4) {
      return 0;
    }
    if (index < 10) {
      return index - 3;
    }
    return index - 6;
  }
  function createBitTree(numBitLevels) {
    return {
      numBitLevels,
      models: initArray(1 << numBitLevels)
    };
  }
  function createProbPrices() {
    const probPrices = [];
    for (let i2 = 8; i2 >= 0; --i2) {
      let start = 1 << 9 - i2 - 1;
      let end = 1 << 9 - i2;
      for (let j = start; j < end; ++j) {
        probPrices[j] = (i2 << 6) + (end - j << 6 >>> 9 - i2 - 1);
      }
    }
    return probPrices;
  }
  function createFastPos() {
    const gFastPos = [0, 1];
    let c = 2;
    for (let slotFast = 2; slotFast < 22; ++slotFast) {
      let k = 1 << (slotFast >> 1) - 1;
      for (let j = 0; j < k; ++j, ++c) {
        gFastPos[c] = slotFast;
      }
    }
    return gFastPos;
  }

  // node_modules/lzma1/lib/decoder.js
  var Decoder = class {
    constructor() {
      __publicField(this, "rangeDecoder");
      __publicField(this, "outWindow");
      // Decoder state
      __publicField(this, "state", 0);
      __publicField(this, "rep0", 0);
      __publicField(this, "rep1", 0);
      __publicField(this, "rep2", 0);
      __publicField(this, "rep3", 0);
      __publicField(this, "prevByte", 0);
      __publicField(this, "nowPos64", 0n);
      __publicField(this, "outSize", 0n);
      // Decoder configuration
      __publicField(this, "posStateMask", 0);
      __publicField(this, "dictSizeCheck", 0);
      // Probability models for different symbols
      __publicField(this, "matchDecoders", []);
      __publicField(this, "rep0LongDecoders", []);
      __publicField(this, "repDecoders", []);
      __publicField(this, "repG0Decoders", []);
      __publicField(this, "repG1Decoders", []);
      __publicField(this, "repG2Decoders", []);
      __publicField(this, "posDecoders", []);
      // Complex decoders
      __publicField(this, "literalDecoder");
      __publicField(this, "posSlotDecoders", []);
      __publicField(this, "lenDecoder");
      __publicField(this, "repLenDecoder");
      __publicField(this, "posAlignDecoder");
      this.rangeDecoder = new RangeDecoder();
      this.outWindow = new LzOutWindow(null, DEFAULT_WINDOW_SIZE);
      this.matchDecoders = initArray(MATCH_DECODERS_SIZE);
      this.rep0LongDecoders = initArray(MATCH_DECODERS_SIZE);
      this.repDecoders = initArray(REP_DECODERS_SIZE);
      this.repG0Decoders = initArray(REP_DECODERS_SIZE);
      this.repG1Decoders = initArray(REP_DECODERS_SIZE);
      this.repG2Decoders = initArray(REP_DECODERS_SIZE);
      this.posDecoders = initArray(POS_DECODERS_SIZE);
      this.literalDecoder = {
        coders: [],
        numPrevBits: 0,
        numPosBits: 0,
        posMask: 0,
        init: () => this.initLiteralDecoder()
      };
      for (let i2 = 0; i2 < 4; i2++) {
        this.posSlotDecoders[i2] = createBitTree(6);
      }
      this.lenDecoder = this.createLenDecoder();
      this.repLenDecoder = this.createLenDecoder();
      this.posAlignDecoder = createBitTree(4);
    }
    // Alias for compatibility with LZMA class
    get literalCoder() {
      return this.literalDecoder;
    }
    /**
     * Read LZMA header, configure decoder, and prepare for decompression.
     */
    initDecompression(input, output) {
      const properties = [];
      for (let i2 = 0; i2 < 5; ++i2) {
        const r = input.readByte();
        if (r === -1) {
          throw new Error("truncated input");
        }
        properties[i2] = r << 24 >> 24;
      }
      if (!this.setDecoderProperties(properties)) {
        throw new Error("corrupted input");
      }
      let outSize;
      {
        let value = 0n;
        for (let i2 = 0; i2 < 8; i2++) {
          const r = input.readByte();
          if (r === -1) {
            throw new Error("truncated input");
          }
          value += BigInt(r & 255) << BigInt(i2 * 8);
        }
        if (value === 0xffffffffffffffffn) {
          outSize = -1n;
        } else if (value > BigInt(_MAX_UINT32)) {
          outSize = -1n;
        } else {
          outSize = value;
        }
      }
      this.rangeDecoder.setStream(input);
      this.flush();
      this.outWindow.stream = null;
      this.outWindow.stream = output;
      this.init();
      this.state = 0;
      this.rep0 = 0;
      this.rep1 = 0;
      this.rep2 = 0;
      this.rep3 = 0;
      this.outSize = outSize;
      this.nowPos64 = 0n;
      this.prevByte = 0;
    }
    /**
     * Full decompression: read header, decode all chunks, flush and cleanup.
     */
    decompress(input, output) {
      this.initDecompression(input, output);
      while (true) {
        const result = this.codeOneChunk();
        if (result === -1) {
          throw new Error("corrupted input");
        }
        const isOutputComplete = this.outSize >= 0n && this.nowPos64 >= this.outSize;
        if (result || isOutputComplete) {
          this.flush();
          this.cleanup();
          return;
        }
      }
    }
    createLenDecoder() {
      const decoder = {
        choice: initArray(CHOICE_ARRAY_SIZE),
        lowCoder: [],
        midCoder: [],
        highCoder: createBitTree(8),
        numPosStates: 0
      };
      return decoder;
    }
    setDecoderProperties(properties) {
      if (properties.length < 5) {
        return false;
      }
      const lc = properties[0] % 9;
      const remainder = Math.floor(properties[0] / 9);
      const lp = remainder % 5;
      const pb = Math.floor(remainder / 5);
      if (pb > 4) {
        return false;
      }
      this.literalDecoder.numPrevBits = lc;
      this.literalDecoder.numPosBits = lp;
      this.literalDecoder.posMask = (1 << lp) - 1;
      this.posStateMask = (1 << pb) - 1;
      let dictSize = 0;
      for (let i2 = 0; i2 < 4; i2++) {
        const unsignedByte = properties[1 + i2] & 255;
        dictSize += unsignedByte << i2 * 8;
      }
      this.dictSizeCheck = Math.max(dictSize, 1);
      if (dictSize > 0) {
        this.outWindow.windowSize = Math.max(dictSize, 4096);
        this.outWindow.buffer = new Uint8Array(this.outWindow.windowSize);
      }
      const numStates = 1 << this.literalDecoder.numPrevBits + this.literalDecoder.numPosBits;
      this.literalDecoder.coders = [];
      for (let i2 = 0; i2 < numStates; i2++) {
        this.literalDecoder.coders[i2] = {
          decoders: initArray(LITERAL_DECODER_SIZE)
          // 0x300
        };
      }
      this.lenDecoder.numPosStates = 1 << pb;
      this.repLenDecoder.numPosStates = 1 << pb;
      this.lenDecoder.lowCoder = [];
      this.lenDecoder.midCoder = [];
      this.repLenDecoder.lowCoder = [];
      this.repLenDecoder.midCoder = [];
      for (let posState = 0; posState < 1 << pb; posState++) {
        this.lenDecoder.lowCoder[posState] = createBitTree(3);
        this.lenDecoder.midCoder[posState] = createBitTree(3);
        this.repLenDecoder.lowCoder[posState] = createBitTree(3);
        this.repLenDecoder.midCoder[posState] = createBitTree(3);
      }
      return true;
    }
    // Methods that modify decoder state
    copyBlock(len) {
      const outputWindow = this.outWindow;
      const distance = this.rep0;
      let pos = outputWindow.pos - distance - 1;
      if (pos < 0) {
        pos += outputWindow.windowSize;
      }
      for (; len != 0; len -= 1) {
        if (pos >= outputWindow.windowSize) {
          pos = 0;
        }
        outputWindow.buffer[outputWindow.pos] = outputWindow.buffer[pos];
        outputWindow.pos += 1;
        pos += 1;
        if (outputWindow.pos >= outputWindow.windowSize) {
          this.flush();
        }
      }
    }
    putByte(b) {
      this.outWindow.buffer[this.outWindow.pos] = b;
      this.outWindow.pos += 1;
      if (this.outWindow.pos >= this.outWindow.windowSize) {
        this.flush();
      }
    }
    getByte(distance) {
      const outputWindow = this.outWindow;
      let pos = outputWindow.pos - distance - 1;
      if (pos < 0) {
        pos += outputWindow.windowSize;
      }
      return outputWindow.buffer[pos];
    }
    getDecoder(pos, prevByte) {
      const positionMask = pos & this.literalDecoder.posMask;
      const prevBitsMask = (prevByte & 255) >>> 8 - this.literalDecoder.numPrevBits;
      const index = (positionMask << this.literalDecoder.numPrevBits) + prevBitsMask;
      return this.literalDecoder.coders[index];
    }
    initLiteralDecoder() {
      let numStates = 1 << this.literalDecoder.numPrevBits + this.literalDecoder.numPosBits;
      for (let i2 = 0; i2 < numStates; ++i2) {
        for (let j = 0; j < this.literalDecoder.coders[i2].decoders.length; j++) {
          this.literalDecoder.coders[i2].decoders[j] = 1024;
        }
      }
    }
    init() {
      this.outWindow.streamPos = 0;
      this.outWindow.pos = 0;
      initBitModels(this.matchDecoders);
      initBitModels(this.rep0LongDecoders);
      initBitModels(this.repDecoders);
      initBitModels(this.repG0Decoders);
      initBitModels(this.repG1Decoders);
      initBitModels(this.repG2Decoders);
      initBitModels(this.posDecoders);
      this.initLiteralDecoder();
      for (let i2 = 0; i2 < 4; ++i2) {
        initBitModels(this.posSlotDecoders[i2].models);
      }
      this.initLenDecoder(this.lenDecoder);
      this.initLenDecoder(this.repLenDecoder);
      initBitModels(this.posAlignDecoder.models);
      this.initRangeDecoder();
    }
    initLenDecoder(decoder) {
      initBitModels(decoder.choice);
      for (let posState = 0; posState < decoder.numPosStates; ++posState) {
        initBitModels(decoder.lowCoder[posState].models);
        initBitModels(decoder.midCoder[posState].models);
      }
      initBitModels(decoder.highCoder.models);
    }
    outWindowReleaseStream() {
      this.flush();
      this.outWindow.stream = null;
    }
    decodeBit(probs, index) {
      return this.rangeDecoder.decodeBit(probs, index);
    }
    decodeDirectBits(numTotalBits) {
      return this.rangeDecoder.decodeDirectBits(numTotalBits);
    }
    initRangeDecoder() {
      this.rangeDecoder.init();
    }
    rangeBitTreeDecoder(bitTree) {
      let bitIndex, m = 1;
      for (bitIndex = bitTree.numBitLevels; bitIndex != 0; bitIndex -= 1) {
        m = (m << 1) + this.decodeBit(bitTree.models, m);
      }
      return m - (1 << bitTree.numBitLevels);
    }
    reverseDecode(models, startIndex, numBitLevels) {
      let symbol = 0;
      for (let bitIndex = 0, m = 1, bit; bitIndex < numBitLevels; ++bitIndex) {
        bit = this.decodeBit(models, startIndex + m);
        m <<= 1;
        m += bit;
        symbol |= bit << bitIndex;
      }
      return symbol;
    }
    reverseDecodeAlignDecoder() {
      let symbol = 0;
      for (let m = 1, bitIndex = 0, bit; bitIndex < this.posAlignDecoder.numBitLevels; ++bitIndex) {
        bit = this.decodeBit(this.posAlignDecoder.models, m);
        m <<= 1;
        m += bit;
        symbol |= bit << bitIndex;
      }
      return symbol;
    }
    // Update the placeholder implementations with actual logic
    decodeNormalWithRangeDecoder(decoder) {
      let symbol = 1;
      do {
        symbol = symbol << 1 | this.decodeBit(decoder.decoders, symbol);
      } while (symbol < 256);
      return symbol << 24 >> 24;
    }
    decodeWithMatchByteWithRangeDecoder(encoder, matchByte) {
      let bit, matchBit, symbol = 1;
      do {
        matchBit = matchByte >> 7 & 1;
        matchByte <<= 1;
        bit = this.decodeBit(encoder.decoders, (1 + matchBit << 8) + symbol);
        symbol = symbol << 1 | bit;
        if (matchBit != bit) {
          while (symbol < 256) {
            symbol = symbol << 1 | this.decodeBit(encoder.decoders, symbol);
          }
          break;
        }
      } while (symbol < 256);
      return symbol << 24 >> 24;
    }
    decodeLenWithRangeDecoder(decoder, posState) {
      if (!this.decodeBit(decoder.choice, 0)) {
        return this.rangeBitTreeDecoder(decoder.lowCoder[posState]);
      }
      let symbol = 8;
      if (!this.decodeBit(decoder.choice, 1)) {
        symbol += this.rangeBitTreeDecoder(decoder.midCoder[posState]);
      } else {
        symbol += 8 + this.rangeBitTreeDecoder(decoder.highCoder);
      }
      return symbol;
    }
    codeOneChunk() {
      let decoder2, distance, len, numDirectBits, positionSlot;
      let posState = Number(this.nowPos64 & 0xffffffffn) & this.posStateMask;
      if (!this.decodeBit(this.matchDecoders, (this.state << 4) + posState)) {
        decoder2 = this.getDecoder(Number(this.nowPos64 & 0xffffffffn), this.prevByte);
        if (this.state < 7) {
          this.prevByte = this.decodeNormalWithRangeDecoder(decoder2);
        } else {
          this.prevByte = this.decodeWithMatchByteWithRangeDecoder(decoder2, this.getByte(this.rep0));
        }
        this.putByte(this.prevByte);
        this.state = stateUpdateChar(this.state);
        this.nowPos64 += 1n;
      } else {
        if (this.decodeBit(this.repDecoders, this.state)) {
          len = 0;
          if (!this.decodeBit(this.repG0Decoders, this.state)) {
            if (!this.decodeBit(this.rep0LongDecoders, (this.state << 4) + posState)) {
              this.state = this.state < 7 ? 9 : 11;
              len = 1;
            }
          } else {
            if (!this.decodeBit(this.repG1Decoders, this.state)) {
              distance = this.rep1;
            } else {
              if (!this.decodeBit(this.repG2Decoders, this.state)) {
                distance = this.rep2;
              } else {
                distance = this.rep3;
                this.rep3 = this.rep2;
              }
              this.rep2 = this.rep1;
            }
            this.rep1 = this.rep0;
            this.rep0 = distance;
          }
          if (!len) {
            len = this.decodeLenWithRangeDecoder(this.repLenDecoder, posState) + 2;
            this.state = this.state < 7 ? 8 : 11;
          }
        } else {
          this.rep3 = this.rep2;
          this.rep2 = this.rep1;
          this.rep1 = this.rep0;
          len = 2 + this.decodeLenWithRangeDecoder(this.lenDecoder, posState);
          this.state = this.state < 7 ? 7 : 10;
          positionSlot = this.rangeBitTreeDecoder(this.posSlotDecoders[getLenToPosState(len)]);
          if (positionSlot >= 4) {
            numDirectBits = (positionSlot >> 1) - 1;
            this.rep0 = (2 | positionSlot & 1) << numDirectBits;
            if (positionSlot < 14) {
              this.rep0 += this.reverseDecode(this.posDecoders, this.rep0 - positionSlot - 1, numDirectBits);
            } else {
              this.rep0 += this.decodeDirectBits(numDirectBits - 4) << 4;
              this.rep0 += this.reverseDecodeAlignDecoder();
              if (this.rep0 < 0) {
                if (this.rep0 == -1) {
                  return 1;
                }
                return -1;
              }
            }
          } else {
            this.rep0 = positionSlot;
          }
        }
        if (BigInt(this.rep0) >= this.nowPos64 || this.rep0 >= this.dictSizeCheck) {
          return -1;
        }
        this.copyBlock(len);
        this.nowPos64 += BigInt(len);
        this.prevByte = this.getByte(0);
      }
      return 0;
    }
    writeToOutput(buffer, data, offset, length) {
      buffer.writeBytes(data, offset, length);
    }
    flush() {
      const size = this.outWindow.pos - this.outWindow.streamPos;
      if (!size) {
        return;
      }
      if (this.outWindow.stream && this.outWindow.buffer) {
        this.outWindow.stream.writeBytes(this.outWindow.buffer, this.outWindow.streamPos, size);
      }
      if (this.outWindow.pos >= this.outWindow.windowSize) {
        this.outWindow.pos = 0;
      }
      this.outWindow.streamPos = this.outWindow.pos;
    }
    /**
     * Cleanup decoder resources
     */
    cleanup() {
      this.outWindow.stream = null;
      this.rangeDecoder.stream = null;
    }
  };

  // node_modules/lzma1/lib/len-coder.js
  var LenEncoder = class {
    constructor() {
      // Choice probability arrays for length range selection
      __publicField(this, "choice", initArray(2));
      // Low range coders (for lengths 2-9)
      __publicField(this, "lowCoder", []);
      // Mid range coders (for lengths 10-17)
      __publicField(this, "midCoder", []);
      // High range coder (for lengths 18+)
      __publicField(this, "highCoder", createBitTree(8));
      // Price optimization properties
      __publicField(this, "tableSize", 0);
      __publicField(this, "prices", []);
      __publicField(this, "counters", []);
      for (let posState = 0; posState < 16; ++posState) {
        this.lowCoder[posState] = createBitTree(3);
        this.midCoder[posState] = createBitTree(3);
      }
    }
    /**
     * Initialize the encoder with specified number of position states
     */
    init(numPosStates) {
      initBitModels(this.choice);
      for (let posState = 0; posState < numPosStates; ++posState) {
        initBitModels(this.lowCoder[posState].models);
        initBitModels(this.midCoder[posState].models);
      }
      initBitModels(this.highCoder.models);
    }
    /**
     * Encode a length value using the provided range encoder
     */
    encode(symbol, posState, rangeEncoder) {
      if (symbol < 8) {
        rangeEncoder.encodeBit(this.choice, 0, 0);
        rangeEncoder.encodeBitTree(this.lowCoder[posState], symbol);
      } else {
        symbol -= 8;
        rangeEncoder.encodeBit(this.choice, 0, 1);
        if (symbol < 8) {
          rangeEncoder.encodeBit(this.choice, 1, 0);
          rangeEncoder.encodeBitTree(this.midCoder[posState], symbol);
        } else {
          rangeEncoder.encodeBit(this.choice, 1, 1);
          rangeEncoder.encodeBitTree(this.highCoder, symbol - 8);
        }
      }
    }
    /**
     * Encode with price table update
     */
    encodeWithUpdate(symbol, posState, rangeEncoder) {
      this.encode(symbol, posState, rangeEncoder);
      if (this.counters && (this.counters[posState] -= 1) == 0) {
        this.counters[posState] = this.tableSize;
      }
    }
    /**
     * Get price for encoding a symbol at the given position state
     */
    getPrice(symbol, posState) {
      return this.prices[posState * 272 + symbol];
    }
    /**
     * Initialize as a price table encoder
     */
    initPriceTable() {
      this.prices = [];
      this.counters = [];
    }
    /**
     * Set table size for price optimization
     */
    setTableSize(size) {
      this.tableSize = size;
    }
    /**
     * Set table size and update internal counters
     */
    setTableSizeAndInitCounters(size, numPosStates) {
      this.tableSize = size;
      if (this.counters) {
        for (let posState = 0; posState < numPosStates; ++posState) {
          this.counters[posState] = size;
        }
      }
    }
    /**
     * Get table size
     */
    getTableSize() {
      return this.tableSize;
    }
    /**
     * Update price tables for all position states
     */
    updateTables(numPosStates) {
      if (!this.prices || !this.counters) {
        this.initPriceTable();
      }
      for (let posState = 0; posState < numPosStates; ++posState) {
        this.setPrices(posState, this.tableSize, this.prices, 0);
        if (this.counters) {
          this.counters[posState] = this.tableSize;
        }
      }
    }
    // Private methods for internal state management
    /**
     * Calculate price for bit tree encoder
     */
    getBitTreePrice(encoder, symbol) {
      let bit, bitIndex, m = 1, price = 0;
      for (bitIndex = encoder.numBitLevels; bitIndex != 0; ) {
        bitIndex -= 1;
        bit = symbol >>> bitIndex & 1;
        price += this.getBitPrice(encoder.models[m], bit);
        m = (m << 1) + bit;
      }
      return price;
    }
    /**
     * Get price for a single bit
     */
    getBitPrice(prob, symbol) {
      return getBitPrice(prob, symbol);
    }
    /**
     * Set prices for all symbols in a position state range
     */
    setPrices(posState, numSymbols, prices, priceIndex) {
      const a0 = this.getBitPrice(this.choice[0], 0);
      const a1 = this.getBitPrice(this.choice[0], 1);
      const b0 = a1 + this.getBitPrice(this.choice[1], 0);
      const b1 = a1 + this.getBitPrice(this.choice[1], 1);
      let i2 = 0;
      const st = priceIndex + posState * 272;
      for (i2 = 0; i2 < 8; ++i2) {
        if (i2 >= numSymbols)
          return;
        prices[st + i2] = a0 + this.getBitTreePrice(this.lowCoder[posState], i2);
      }
      for (; i2 < 16; ++i2) {
        if (i2 >= numSymbols)
          return;
        prices[st + i2] = b0 + this.getBitTreePrice(this.midCoder[posState], i2 - 8);
      }
      for (; i2 < numSymbols; ++i2) {
        prices[st + i2] = b1 + this.getBitTreePrice(this.highCoder, i2 - 8 - 8);
      }
    }
  };

  // node_modules/lzma1/lib/lit-coder.js
  var LitSubCoder = class {
    constructor() {
      __publicField(this, "coders");
      this.coders = initArray(768, 1024);
    }
    /**
     * Decode normal literal symbol
     */
    decodeNormal(rd) {
      let symbol = 1;
      while (symbol < 256) {
        const i2 = rd.decodeBit(this.coders, symbol);
        symbol = symbol << 1 | i2;
      }
      return symbol & 255;
    }
    /**
     * Decode literal symbol with match byte context
     */
    decodeWithMatchByte(rd, matchByte) {
      let uMatchByte = matchByte;
      let symbol = 1;
      while (symbol < 256) {
        const matchBit = uMatchByte >> 7 & 1;
        uMatchByte <<= 1;
        const bit = rd.decodeBit(this.coders, (1 + matchBit << 8) + symbol);
        symbol = symbol << 1 | bit;
        if (matchBit !== bit) {
          while (symbol < 256) {
            const i2 = rd.decodeBit(this.coders, symbol);
            symbol = symbol << 1 | i2;
          }
          break;
        }
      }
      return symbol & 255;
    }
    /**
     * Encode literal symbol
     */
    encode(re, symbol) {
      let context = 1;
      for (let i2 = 7; i2 >= 0; i2--) {
        const bit = symbol >> i2 & 1;
        re.encodeBit(this.coders, context, bit);
        context = context << 1 | bit;
      }
    }
    /**
     * Encode literal symbol with match byte context
     */
    encodeMatched(re, matchByte, symbol) {
      let uMatchByte = matchByte;
      let context = 1;
      let same = true;
      for (let i2 = 7; i2 >= 0; i2--) {
        const bit = symbol >> i2 & 1;
        let state = context;
        if (same) {
          const matchBit = uMatchByte >> i2 & 1;
          state += 1 + matchBit << 8;
          same = matchBit === bit;
        }
        re.encodeBit(this.coders, state, bit);
        context = context << 1 | bit;
      }
    }
    /**
     * Get price for encoding literal symbol
     */
    getPrice(matchMode, matchByte, symbol) {
      let uMatchByte = matchByte;
      let price = 0;
      let context = 1;
      let i2 = 7;
      if (matchMode) {
        while (i2 >= 0) {
          const matchBit = uMatchByte >> i2 & 1;
          const bit = symbol >> i2 & 1;
          price += getBitPrice(this.coders[1 + matchBit << 8 + context], bit);
          context = context << 1 | bit;
          if (matchBit !== bit) {
            i2--;
            break;
          }
          i2--;
        }
      }
      while (i2 >= 0) {
        const bit = symbol >> i2 & 1;
        price += getBitPrice(this.coders[context], bit);
        context = context << 1 | bit;
        i2--;
      }
      return price;
    }
    /**
     * Reset coder to initial state
     */
    reset() {
      this.coders.fill(1024);
    }
    /**
     * Get decoders array (for compatibility with LiteralDecoderEncoder2)
     */
    get decoders() {
      return this.coders;
    }
  };
  var LitCoder = class {
    constructor(numPosBits, numPrevBits) {
      __publicField(this, "_coders");
      __publicField(this, "_numPrevBits");
      __publicField(this, "_posMask");
      const numStates = 1 << numPrevBits + numPosBits;
      this._coders = [];
      this._numPrevBits = numPrevBits;
      this._posMask = (1 << numPosBits) - 1;
      for (let i2 = 0; i2 < numStates; i2++) {
        this._coders[i2] = new LitSubCoder();
      }
    }
    /**
     * Get sub-coder for position and previous byte
     */
    getSubCoder(pos, prevByte) {
      return this._coders[((pos & this._posMask) << this._numPrevBits) + (prevByte >> 8 - this._numPrevBits)];
    }
    /**
     * Reset all sub-coders
     */
    reset() {
      this._coders.forEach((coder) => coder.reset());
    }
    /**
     * Get number of previous bits (for compatibility)
     */
    get numPrevBits() {
      return this._numPrevBits;
    }
    /**
     * Get number of position bits (for compatibility)
     */
    get numPosBits() {
      return Math.log2(this._posMask + 1);
    }
    /**
     * Get position mask (for compatibility)
     */
    get posMask() {
      return this._posMask;
    }
    /**
     * Get coders array (for compatibility)
     */
    get coders() {
      return this._coders;
    }
  };

  // node_modules/lzma1/lib/match-finder.js
  var BinTreeMatchFinder = class {
    constructor() {
      // Input window fields
      __publicField(this, "_posLimit", 0);
      __publicField(this, "_bufferBase", new Uint8Array(0));
      __publicField(this, "_pos", 0);
      __publicField(this, "_streamPos", 0);
      __publicField(this, "_streamEndWasReached", 0);
      __publicField(this, "_bufferOffset", 0);
      __publicField(this, "_blockSize", 0);
      __publicField(this, "_keepSizeBefore", 0);
      __publicField(this, "_keepSizeAfter", 0);
      __publicField(this, "_pointerToLastSafePosition", 0);
      __publicField(this, "_stream", null);
      // Hash and tree fields
      __publicField(this, "HASH_ARRAY", true);
      __publicField(this, "kNumHashDirectBytes", 0);
      __publicField(this, "kMinMatchCheck", 4);
      __publicField(this, "kFixHashSize", 66560);
      __publicField(this, "_hashMask", 0);
      __publicField(this, "_hashSizeSum", 0);
      __publicField(this, "_hash", new Int32Array(0));
      __publicField(this, "_cyclicBufferSize", 0);
      __publicField(this, "_cyclicBufferPos", 0);
      __publicField(this, "_son", new Int32Array(0));
      __publicField(this, "_matchMaxLen", 0);
      __publicField(this, "_cutValue", 255);
    }
    // --- LzInWindow methods ---
    getIndexByte(index) {
      return this._bufferBase[this._bufferOffset + this._pos + index];
    }
    getMatchLen(index, distance, limit2) {
      if (this._streamEndWasReached) {
        if (this._pos + index + limit2 > this._streamPos) {
          limit2 = this._streamPos - (this._pos + index);
        }
      }
      ++distance;
      let i2;
      const pby = this._bufferOffset + this._pos + index;
      for (i2 = 0; i2 < limit2 && this._bufferBase[pby + i2] == this._bufferBase[pby + i2 - distance]; ++i2)
        ;
      return i2;
    }
    getNumAvailableBytes() {
      return this._streamPos - this._pos;
    }
    moveBlock() {
      let offset = this._bufferOffset + this._pos - this._keepSizeBefore;
      if (offset > 0) {
        --offset;
      }
      const numBytes = this._bufferOffset + this._streamPos - offset;
      this._bufferBase.copyWithin(0, offset, offset + numBytes);
      this._bufferOffset -= offset;
    }
    movePosInWindow() {
      this._pos += 1;
      if (this._pos > this._posLimit) {
        const pointerToPosition = this._bufferOffset + this._pos;
        if (pointerToPosition > this._pointerToLastSafePosition) {
          this.moveBlock();
        }
        this.readBlock();
      }
    }
    readBlock() {
      if (this._streamEndWasReached) {
        return;
      }
      while (true) {
        const size = -this._bufferOffset + this._blockSize - this._streamPos;
        if (!size) {
          return;
        }
        const bytesRead = this.readFromStream(this._bufferOffset + this._streamPos, size);
        if (bytesRead == -1) {
          this._posLimit = this._streamPos;
          const pointerToPosition = this._bufferOffset + this._posLimit;
          if (pointerToPosition > this._pointerToLastSafePosition) {
            this._posLimit = this._pointerToLastSafePosition - this._bufferOffset;
          }
          this._streamEndWasReached = 1;
          return;
        }
        this._streamPos += bytesRead;
        if (this._streamPos >= this._pos + this._keepSizeAfter) {
          this._posLimit = this._streamPos - this._keepSizeAfter;
        }
      }
    }
    reduceOffsets(subValue) {
      this._bufferOffset += subValue;
      this._posLimit -= subValue;
      this._pos -= subValue;
      this._streamPos -= subValue;
    }
    readFromStream(off, len) {
      const stream = this._stream;
      const buffer = this._bufferBase;
      return stream.readBytes(buffer, off, len);
    }
    // --- Match finder configuration methods ---
    createBuffers(keepSizeBefore, keepSizeAfter, keepSizeReserv) {
      this._keepSizeBefore = keepSizeBefore;
      this._keepSizeAfter = keepSizeAfter;
      const blockSize = keepSizeBefore + keepSizeAfter + keepSizeReserv;
      if (this._blockSize != blockSize) {
        this._bufferBase = new Uint8Array(blockSize);
        this._blockSize = blockSize;
      }
      this._pointerToLastSafePosition = this._blockSize - keepSizeAfter;
    }
    create(dictionarySize, numFastBytes, keepAddBufferBefore, keepAddBufferAfter) {
      if (dictionarySize < DICTIONARY_SIZE_THRESHOLD) {
        this._cutValue = 16 + (numFastBytes >> 1);
        const windowReservSize = ~~((dictionarySize + keepAddBufferBefore + numFastBytes + keepAddBufferAfter) / 2) + 256;
        this.createBuffers(dictionarySize + keepAddBufferBefore, numFastBytes + keepAddBufferAfter, windowReservSize);
        this._matchMaxLen = numFastBytes;
        const cyclicBufferSize = dictionarySize + 1;
        if (this._cyclicBufferSize !== cyclicBufferSize) {
          this._cyclicBufferSize = cyclicBufferSize;
          this._son = new Int32Array(cyclicBufferSize * 2);
        }
        let hs = 65536;
        if (this.HASH_ARRAY) {
          hs = dictionarySize - 1;
          hs |= hs >> 1;
          hs |= hs >> 2;
          hs |= hs >> 4;
          hs |= hs >> 8;
          hs >>= 1;
          hs |= 65535;
          if (hs > 16777216) {
            hs >>= 1;
          }
          this._hashMask = hs;
          hs += 1;
          const finalHashSizeSum = hs + this.kFixHashSize;
          if (finalHashSizeSum !== this._hashSizeSum) {
            this._hashSizeSum = finalHashSizeSum;
            this._hash = new Int32Array(finalHashSizeSum);
          }
        } else {
          if (hs !== this._hashSizeSum) {
            this._hashSizeSum = hs;
            this._hash = new Int32Array(hs);
          }
        }
      }
    }
    // --- Match finding methods ---
    getMatches(distances) {
      let count2, cur, curMatch, curMatch2, curMatch3, cyclicPos, delta, hash2Value, hash3Value, hashValue, len, len0, len1, lenLimit, matchMinPos, maxLen, offset, pby1, ptr0, ptr1, temp;
      if (this._pos + this._matchMaxLen <= this._streamPos) {
        lenLimit = this._matchMaxLen;
      } else {
        lenLimit = this._streamPos - this._pos;
        if (lenLimit < this.kMinMatchCheck) {
          this.movePos();
          return 0;
        }
      }
      offset = 0;
      matchMinPos = this._pos > this._cyclicBufferSize ? this._pos - this._cyclicBufferSize : 0;
      cur = this._bufferOffset + this._pos;
      maxLen = 1;
      hash2Value = 0;
      hash3Value = 0;
      if (this.HASH_ARRAY) {
        temp = CRC32_TABLE[this._bufferBase[cur]] ^ this._bufferBase[cur + 1];
        hash2Value = temp & 1023;
        temp ^= this._bufferBase[cur + 2] << 8;
        hash3Value = temp & 65535;
        hashValue = (temp ^ CRC32_TABLE[this._bufferBase[cur + 3]] << 5) & this._hashMask;
      } else {
        hashValue = this._bufferBase[cur] ^ this._bufferBase[cur + 1] << 8;
      }
      curMatch = this._hash[this.kFixHashSize + hashValue] || 0;
      if (this.HASH_ARRAY) {
        curMatch2 = this._hash[hash2Value] || 0;
        curMatch3 = this._hash[1024 + hash3Value] || 0;
        this._hash[hash2Value] = this._pos;
        this._hash[1024 + hash3Value] = this._pos;
        if (curMatch2 > matchMinPos) {
          if (this._bufferBase[this._bufferOffset + curMatch2] == this._bufferBase[cur]) {
            distances[offset++] = maxLen = 2;
            distances[offset++] = this._pos - curMatch2 - 1;
          }
        }
        if (curMatch3 > matchMinPos) {
          if (this._bufferBase[this._bufferOffset + curMatch3] == this._bufferBase[cur]) {
            if (curMatch3 == curMatch2) {
              offset -= 2;
            }
            distances[offset++] = maxLen = 3;
            distances[offset++] = this._pos - curMatch3 - 1;
            curMatch2 = curMatch3;
          }
        }
        if (offset != 0 && curMatch2 == curMatch) {
          offset -= 2;
          maxLen = 1;
        }
      }
      this._hash[this.kFixHashSize + hashValue] = this._pos;
      ptr0 = (this._cyclicBufferPos << 1) + 1;
      ptr1 = this._cyclicBufferPos << 1;
      len0 = len1 = this.kNumHashDirectBytes;
      if (this.kNumHashDirectBytes != 0) {
        if (curMatch > matchMinPos) {
          if (this._bufferBase[this._bufferOffset + curMatch + this.kNumHashDirectBytes] != this._bufferBase[cur + this.kNumHashDirectBytes]) {
            distances[offset++] = maxLen = this.kNumHashDirectBytes;
            distances[offset++] = this._pos - curMatch - 1;
          }
        }
      }
      count2 = this._cutValue;
      while (1) {
        if (curMatch <= matchMinPos || count2 == 0) {
          count2 -= 1;
          this._son[ptr0] = this._son[ptr1] = 0;
          break;
        }
        delta = this._pos - curMatch;
        cyclicPos = (delta <= this._cyclicBufferPos ? this._cyclicBufferPos - delta : this._cyclicBufferPos - delta + this._cyclicBufferSize) << 1;
        pby1 = this._bufferOffset + curMatch;
        len = len0 < len1 ? len0 : len1;
        if (this._bufferBase[pby1 + len] == this._bufferBase[cur + len]) {
          while ((len += 1) != lenLimit) {
            if (this._bufferBase[pby1 + len] != this._bufferBase[cur + len]) {
              break;
            }
          }
          if (maxLen < len) {
            distances[offset++] = maxLen = len;
            distances[offset++] = delta - 1;
            if (len == lenLimit) {
              this._son[ptr1] = this._son[cyclicPos];
              this._son[ptr0] = this._son[cyclicPos + 1];
              break;
            }
          }
        }
        if (this._bufferBase[pby1 + len] < this._bufferBase[cur + len]) {
          this._son[ptr1] = curMatch;
          ptr1 = cyclicPos + 1;
          curMatch = this._son[ptr1];
          len1 = len;
        } else {
          this._son[ptr0] = curMatch;
          ptr0 = cyclicPos;
          curMatch = this._son[ptr0];
          len0 = len;
        }
      }
      this.movePos();
      return offset;
    }
    skip(num) {
      let count2, cur, curMatch, cyclicPos, delta, hash2Value, hash3Value, hashValue, len, len0, len1, lenLimit, matchMinPos, pby1, ptr0, ptr1, temp;
      do {
        if (this._pos + this._matchMaxLen <= this._streamPos) {
          lenLimit = this._matchMaxLen;
        } else {
          lenLimit = this._streamPos - this._pos;
          if (lenLimit < this.kMinMatchCheck) {
            this.movePos();
            continue;
          }
        }
        matchMinPos = this._pos > this._cyclicBufferSize ? this._pos - this._cyclicBufferSize : 0;
        cur = this._bufferOffset + this._pos;
        if (this.HASH_ARRAY) {
          temp = CRC32_TABLE[this._bufferBase[cur]] ^ this._bufferBase[cur + 1];
          hash2Value = temp & 1023;
          this._hash[hash2Value] = this._pos;
          temp ^= this._bufferBase[cur + 2] << 8;
          hash3Value = temp & 65535;
          this._hash[1024 + hash3Value] = this._pos;
          hashValue = (temp ^ CRC32_TABLE[this._bufferBase[cur + 3]] << 5) & this._hashMask;
        } else {
          hashValue = this._bufferBase[cur] ^ this._bufferBase[cur + 1] << 8;
        }
        curMatch = this._hash[this.kFixHashSize + hashValue];
        this._hash[this.kFixHashSize + hashValue] = this._pos;
        ptr0 = (this._cyclicBufferPos << 1) + 1;
        ptr1 = this._cyclicBufferPos << 1;
        len0 = len1 = this.kNumHashDirectBytes;
        count2 = this._cutValue;
        while (1) {
          if (curMatch <= matchMinPos || count2 == 0) {
            count2 -= 1;
            this._son[ptr0] = this._son[ptr1] = 0;
            break;
          }
          delta = this._pos - curMatch;
          cyclicPos = (delta <= this._cyclicBufferPos ? this._cyclicBufferPos - delta : this._cyclicBufferPos - delta + this._cyclicBufferSize) << 1;
          pby1 = this._bufferOffset + curMatch;
          len = len0 < len1 ? len0 : len1;
          if (this._bufferBase[pby1 + len] == this._bufferBase[cur + len]) {
            while ((len += 1) != lenLimit) {
              if (this._bufferBase[pby1 + len] != this._bufferBase[cur + len]) {
                break;
              }
            }
            if (len == lenLimit) {
              this._son[ptr1] = this._son[cyclicPos];
              this._son[ptr0] = this._son[cyclicPos + 1];
              break;
            }
          }
          if (this._bufferBase[pby1 + len] < this._bufferBase[cur + len]) {
            this._son[ptr1] = curMatch;
            ptr1 = cyclicPos + 1;
            curMatch = this._son[ptr1];
            len1 = len;
          } else {
            this._son[ptr0] = curMatch;
            ptr0 = cyclicPos;
            curMatch = this._son[ptr0];
            len0 = len;
          }
        }
        this.movePos();
      } while ((num -= 1) != 0);
    }
    movePos() {
      if ((this._cyclicBufferPos += 1) >= this._cyclicBufferSize) {
        this._cyclicBufferPos = 0;
      }
      this.movePosInWindow();
      if (this._pos == DICTIONARY_SIZE_THRESHOLD) {
        const subValue = this._pos - this._cyclicBufferSize;
        this.normalizeLinks(this._son, this._cyclicBufferSize * 2, subValue);
        this.normalizeLinks(this._hash, this._hashSizeSum, subValue);
        this.reduceOffsets(subValue);
      }
    }
    init() {
      this._bufferOffset = 0;
      this._pos = 0;
      this._streamPos = 0;
      this._streamEndWasReached = 0;
      this.readBlock();
      this._cyclicBufferPos = 0;
      this.reduceOffsets(-1);
    }
    /**
     * This is only called after reading one whole gigabyte.
     */
    normalizeLinks(items, numItems, subValue) {
      for (let i2 = 0; i2 < numItems; ++i2) {
        let value = items[i2];
        if (value <= subValue) {
          value = 0;
        } else {
          value -= subValue;
        }
        items[i2] = value;
      }
    }
    setType(numHashBytes) {
      this.HASH_ARRAY = numHashBytes > 2;
      if (this.HASH_ARRAY) {
        this.kNumHashDirectBytes = 0;
        this.kMinMatchCheck = 4;
        this.kFixHashSize = 66560;
      } else {
        this.kNumHashDirectBytes = 2;
        this.kMinMatchCheck = 3;
        this.kFixHashSize = 0;
      }
    }
  };

  // node_modules/lzma1/lib/encoder.js
  var bitTreePriceCache = /* @__PURE__ */ new Map();
  function getDirectBitsPrice(numBits) {
    return numBits << 6;
  }
  function getBitTreePrice(bitTree, symbol) {
    const cacheKey = bitTree.numBitLevels << 16 | symbol;
    if (bitTreePriceCache.has(cacheKey)) {
      return bitTreePriceCache.get(cacheKey);
    }
    let price = 0;
    let modelIndex = 1;
    for (let bitIndex = bitTree.numBitLevels; bitIndex > 0; bitIndex--) {
      const bit = symbol >>> bitIndex - 1 & 1;
      price += getBitPrice(bitTree.models[modelIndex], bit);
      modelIndex = (modelIndex << 1) + bit;
    }
    if (bitTreePriceCache.size < 1e4) {
      bitTreePriceCache.set(cacheKey, price);
    }
    return price;
  }
  var EncoderState = class {
    constructor() {
      // Core state
      __publicField(this, "state", 0);
      __publicField(this, "previousByte", 0);
      __publicField(this, "position", 0n);
      // Repetition distances (LZ77 back-references)
      __publicField(this, "repDistances", [0, 0, 0, 0]);
      // Match finding state
      __publicField(this, "longestMatchLength", 0);
      __publicField(this, "longestMatchWasFound", false);
      __publicField(this, "additionalOffset", 0);
      // Probability models for different encoding decisions
      __publicField(this, "isMatch", initArray(192));
      __publicField(this, "isRep", initArray(12));
      __publicField(this, "isRepG0", initArray(12));
      __publicField(this, "isRepG1", initArray(12));
      __publicField(this, "isRepG2", initArray(12));
      __publicField(this, "isRep0Long", initArray(192));
    }
    /**
     * Initialize all probability models to default values
     */
    initModels() {
      initBitModels(this.isMatch);
      initBitModels(this.isRep);
      initBitModels(this.isRepG0);
      initBitModels(this.isRepG1);
      initBitModels(this.isRepG2);
      initBitModels(this.isRep0Long);
    }
    /**
     * Update repetition distances when a new match is found
     */
    updateRepDistances(newDistance, repIndex) {
      if (repIndex === 0) {
        this.repDistances[3] = this.repDistances[2];
        this.repDistances[2] = this.repDistances[1];
        this.repDistances[1] = this.repDistances[0];
        this.repDistances[0] = newDistance;
      } else {
        const temp = this.repDistances[repIndex];
        for (let i2 = repIndex; i2 > 0; i2--) {
          this.repDistances[i2] = this.repDistances[i2 - 1];
        }
        this.repDistances[0] = temp;
      }
    }
  };
  var PositionEncoder = class {
    constructor() {
      __publicField(this, "posSlotEncoder", []);
      __publicField(this, "posEncoders", initArray(114));
      __publicField(this, "posAlignEncoder");
      for (let lenState = 0; lenState < 4; lenState++) {
        this.posSlotEncoder[lenState] = createBitTree(6);
      }
      this.posAlignEncoder = createBitTree(4);
    }
    /**
     * Initialize all position models
     */
    init() {
      for (const encoder of this.posSlotEncoder) {
        initBitModels(encoder.models);
      }
      initBitModels(this.posEncoders);
      initBitModels(this.posAlignEncoder.models);
    }
    /**
     * Encode position using optimal method
     */
    encodePosition(distance, lenState, rangeEncoder) {
      const posSlot = this.getPosSlot(distance);
      rangeEncoder.encodeBitTree(this.posSlotEncoder[lenState], posSlot);
      if (posSlot >= 4) {
        const footerBits = (posSlot >> 1) - 1;
        const baseVal = (2 | posSlot & 1) << footerBits;
        const posReduced = distance - baseVal;
        if (posSlot < 14) {
          this.encodeReverseBits(posReduced, footerBits, rangeEncoder);
        } else {
          rangeEncoder.encodeDirectBits(posReduced >> 4, footerBits - 4);
          rangeEncoder.encodeBitTree(this.posAlignEncoder, posReduced & 15);
        }
      }
    }
    /**
     * Calculate price for encoding a position
     */
    getPositionPrice(distance, lenState) {
      const posSlot = this.getPosSlot(distance);
      let price = getBitTreePrice(this.posSlotEncoder[lenState], posSlot);
      if (posSlot >= 4) {
        const footerBits = (posSlot >> 1) - 1;
        const baseVal = (2 | posSlot & 1) << footerBits;
        const posReduced = distance - baseVal;
        if (posSlot < 14) {
          price += this.getReverseBitsPrice(posReduced, footerBits);
        } else {
          price += getDirectBitsPrice(footerBits - 4);
          price += getBitTreePrice(this.posAlignEncoder, posReduced & 15);
        }
      }
      return price;
    }
    getPosSlot(distance) {
      if (distance < 4)
        return distance;
      if (distance < 1 << 31 - 11) {
        return G_FAST_POS[distance >> 6] + 12;
      }
      return G_FAST_POS[distance >> 26] + 52;
    }
    encodeReverseBits(value, numBits, rangeEncoder) {
      let modelIndex = 1;
      for (let i2 = 0; i2 < numBits; i2++) {
        const bit = value & 1;
        rangeEncoder.encodeBit(this.posEncoders, modelIndex, bit);
        modelIndex = modelIndex << 1 | bit;
        value >>>= 1;
      }
    }
    getReverseBitsPrice(value, numBits) {
      let price = 0;
      let modelIndex = 1;
      for (let i2 = 0; i2 < numBits; i2++) {
        const bit = value & 1;
        price += getBitPrice(this.posEncoders[modelIndex], bit);
        modelIndex = modelIndex << 1 | bit;
        value >>>= 1;
      }
      return price;
    }
  };
  var Encoder = class {
    constructor() {
      __publicField(this, "encoderState", new EncoderState());
      __publicField(this, "positionEncoder", new PositionEncoder());
      // Core state properties
      __publicField(this, "_state", 0);
      __publicField(this, "_previousByte", 0);
      __publicField(this, "_distTableSize", 0);
      __publicField(this, "_longestMatchWasFound", 0);
      __publicField(this, "_optimumEndIndex", 0);
      __publicField(this, "_optimumCurrentIndex", 0);
      __publicField(this, "_additionalOffset", 0);
      // Dictionary and match finding
      __publicField(this, "_dictionarySize", 0);
      __publicField(this, "_matchFinder", null);
      __publicField(this, "_dictionarySizePrev", 0);
      __publicField(this, "_numFastBytes", 0);
      // Literal encoding configuration
      __publicField(this, "_numLiteralContextBits", 0);
      __publicField(this, "_numLiteralPosStateBits", 0);
      __publicField(this, "_posStateBits", 0);
      __publicField(this, "_posStateMask", 0);
      // Stream and processing state
      __publicField(this, "_needReleaseMFStream", 0);
      __publicField(this, "_inStream", null);
      __publicField(this, "_finished", 0);
      __publicField(this, "nowPos64", 0n);
      // Distance and repetition arrays
      __publicField(this, "_repDistances", initArray(4));
      __publicField(this, "_optimum", []);
      // Range encoder
      __publicField(this, "_rangeEncoder", {
        stream: null,
        rrange: 0,
        cache: 0,
        low: 0n,
        cacheSize: 0,
        position: 0n,
        encodeBit: () => {
        },
        encodeBitTree: () => {
        },
        encodeDirectBits: () => {
        }
      });
      // Bit model arrays for different types of encoding decisions
      __publicField(this, "_isMatch", initArray(192));
      __publicField(this, "_isRep", initArray(12));
      __publicField(this, "_isRepG0", initArray(12));
      __publicField(this, "_isRepG1", initArray(12));
      __publicField(this, "_isRepG2", initArray(12));
      __publicField(this, "_isRep0Long", initArray(192));
      // Position and alignment encoders
      __publicField(this, "_posSlotEncoder", []);
      __publicField(this, "_posEncoders", initArray(114));
      __publicField(this, "_posAlignEncoder", null);
      // Length encoders
      __publicField(this, "_lenEncoder", null);
      __publicField(this, "_repMatchLenEncoder", null);
      // Literal encoder
      __publicField(this, "_literalEncoder", null);
      // Distance and price arrays
      __publicField(this, "_matchDistances", []);
      __publicField(this, "_posSlotPrices", []);
      __publicField(this, "_distancesPrices", []);
      __publicField(this, "_alignPrices", initArray(16));
      __publicField(this, "_matchPriceCount", 0);
      __publicField(this, "_alignPriceCount", 0);
      // Optimization arrays
      __publicField(this, "reps", initArray(4));
      __publicField(this, "repLens", initArray(4));
      // Processing counters
      __publicField(this, "processedInSize", [0n]);
      __publicField(this, "processedOutSize", [0n]);
      __publicField(this, "finished", [0]);
      __publicField(this, "properties", new Uint8Array(5));
      __publicField(this, "tempPrices", initArray(128));
      // 128
      // Match finding properties
      __publicField(this, "_longestMatchLength", 0);
      __publicField(this, "_matchFinderType", 1);
      __publicField(this, "_numDistancePairs", 0);
      __publicField(this, "_numFastBytesPrev", -1);
      __publicField(this, "backRes", 0);
    }
    /**
     * Initialize basic encoder state
     */
    baseInit() {
      this._state = 0;
      this._previousByte = 0;
      for (let i2 = 0; i2 < 4; ++i2) {
        this._repDistances[i2] = 0;
      }
    }
    /**
     * Get optimum array
     */
    getOptimum() {
      return this._optimum;
    }
    /**
     * Get back result
     */
    getBackRes() {
      return this.backRes;
    }
    setBackRes(backRes) {
      this.backRes = backRes;
    }
    init() {
      this.baseInit();
      this.encoderState.initModels();
      this.positionEncoder.init();
      this._optimum = [];
      for (let i2 = 0; i2 < 4096; i2++) {
        this._optimum[i2] = {};
      }
      this.initEncoderState();
      initBitModels(this._isMatch);
      initBitModels(this._isRep0Long);
      initBitModels(this._isRep);
      initBitModels(this._isRepG0);
      initBitModels(this._isRepG1);
      initBitModels(this._isRepG2);
      initBitModels(this._posEncoders);
      this.initLiteralEncoder();
      for (let i2 = 0; i2 < 4; ++i2) {
        initBitModels(this._posSlotEncoder[i2].models);
      }
      if (this._lenEncoder) {
        this._lenEncoder.init(1 << this._posStateBits);
      }
      if (this._repMatchLenEncoder) {
        this._repMatchLenEncoder.init(1 << this._posStateBits);
      }
      if (this._posAlignEncoder) {
        initBitModels(this._posAlignEncoder.models);
      }
      this._longestMatchWasFound = 0;
      this._optimumEndIndex = 0;
      this._optimumCurrentIndex = 0;
      this._additionalOffset = 0;
    }
    /**
     * Initialize encoder range coder
     */
    initEncoderState() {
      this._rangeEncoder.low = 0n;
      this._rangeEncoder.rrange = 4294967295;
      this._rangeEncoder.cacheSize = 1;
      this._rangeEncoder.cache = 0;
      this._rangeEncoder.position = 0n;
    }
    /**
     * Initialize literal encoder
     */
    initLiteralEncoder() {
      const totalStates = 1 << this._literalEncoder.numPrevBits + this._literalEncoder.numPosBits;
      for (let i2 = 0; i2 < totalStates; ++i2) {
        initBitModels(this._literalEncoder.coders[i2].decoders);
      }
    }
    /**
     * Create optimum structures
     */
    createOptimumStructures() {
      for (let i2 = 0; i2 < 4096; ++i2) {
        this._optimum[i2] = {};
      }
      for (let i2 = 0; i2 < 4; ++i2) {
        this._posSlotEncoder[i2] = createBitTree(6);
      }
    }
    /**
     * Create length price table encoder
     */
    createLenPriceTableEncoder() {
      const encoder = new LenEncoder();
      encoder.initPriceTable();
      return encoder;
    }
    /**
     * Create literal encoder encoder2
     */
    createLiteralEncoderEncoder2() {
      const encoder = {
        decoders: initArray(768)
      };
      return encoder;
    }
    /**
     * Create literal encoder
     */
    createLiteralEncoder() {
      if (this._literalEncoder != null && this._literalEncoder.numPrevBits == this._numLiteralContextBits && this._literalEncoder.numPosBits == this._numLiteralPosStateBits) {
        return;
      }
      this._literalEncoder = new LitCoder(this._numLiteralPosStateBits, this._numLiteralContextBits);
    }
    /**
     * Initialize completely with proper encoder state
     */
    initialize() {
      this._lenEncoder = this.createLenPriceTableEncoder();
      this._repMatchLenEncoder = this.createLenPriceTableEncoder();
      this._posAlignEncoder = createBitTree(4);
      this._optimum = [];
      this.createOptimumStructures();
      this.createLiteralEncoder();
      this.init();
    }
    /**
     * Configure encoder settings
     */
    configure(mode) {
      this.setDictionarySize(1 << mode.searchDepth);
      this._numFastBytes = mode.filterStrength;
      this._matchFinderType = mode.modeIndex;
      this._numLiteralContextBits = 3;
      this._numLiteralPosStateBits = 0;
      this._posStateBits = 2;
      this._posStateMask = 3;
    }
    /**
     * Set dictionary size
     */
    setDictionarySize(dictionarySize) {
      this._dictionarySize = dictionarySize;
      let dicLogSize = 0;
      for (; dictionarySize > 1 << dicLogSize; ++dicLogSize)
        ;
      this._distTableSize = dicLogSize * 2;
    }
    /**
     * Encode a bit using range coder
     */
    encodeBit(probs, index, symbol) {
      const rangeEncoder = this._rangeEncoder;
      let newBound, prob = probs[index];
      newBound = (rangeEncoder.rrange >>> 11) * prob;
      if (!symbol) {
        rangeEncoder.rrange = newBound;
        probs[index] = prob + (2048 - prob >>> 5);
      } else {
        rangeEncoder.low += BigInt(newBound >>> 0);
        rangeEncoder.rrange -= newBound;
        probs[index] = prob - (prob >>> 5);
      }
      if (!(rangeEncoder.rrange & -16777216)) {
        rangeEncoder.rrange <<= 8;
        this.shiftLow();
      }
    }
    /**
     * Encode bit tree
     */
    encodeBitTree(encoder, symbol) {
      let bit, bitIndex, m = 1;
      for (bitIndex = encoder.numBitLevels; bitIndex != 0; ) {
        bitIndex -= 1;
        bit = symbol >>> bitIndex & 1;
        this.encodeBit(encoder.models, m, bit);
        m = m << 1 | bit;
      }
    }
    /**
     * Encode literal
     */
    encodeLiteral(encoder, symbol) {
      let bit, context = 1;
      for (let i2 = 7; i2 >= 0; --i2) {
        bit = symbol >> i2 & 1;
        this.encodeBit(encoder.decoders, context, bit);
        context = context << 1 | bit;
      }
    }
    /**
     * Encode matched literal
     */
    encodeMatched(encoder, matchByte, symbol) {
      let bit, matchBit, state, same = true, context = 1;
      for (let i2 = 7; i2 >= 0; --i2) {
        bit = symbol >> i2 & 1;
        state = context;
        if (same) {
          matchBit = matchByte >> i2 & 1;
          state += 1 + matchBit << 8;
          same = matchBit === bit;
        }
        this.encodeBit(encoder.decoders, state, bit);
        context = context << 1 | bit;
      }
    }
    /**
     * Encode length using direct method calls
     */
    encodeLength(encoder, symbol, posState) {
      encoder.encode(symbol, posState, this);
    }
    /**
     * Encode direct bits
     */
    encodeDirectBits(valueToEncode, numTotalBits) {
      const rangeEncoder = this._rangeEncoder;
      for (let i2 = numTotalBits - 1; i2 >= 0; i2 -= 1) {
        rangeEncoder.rrange >>>= 1;
        if ((valueToEncode >>> i2 & 1) == 1) {
          rangeEncoder.low += BigInt(rangeEncoder.rrange >>> 0);
        }
        if (!(rangeEncoder.rrange & -16777216)) {
          rangeEncoder.rrange <<= 8;
          this.shiftLow();
        }
      }
    }
    /**
     * Reverse encode
     */
    reverseEncode(symbol) {
      const posAlignEncoder = this._posAlignEncoder;
      if (!posAlignEncoder)
        return;
      let bit, m = 1;
      for (let i2 = 0; i2 < posAlignEncoder.numBitLevels; ++i2) {
        bit = symbol & 1;
        this.encodeBit(posAlignEncoder.models, m, bit);
        m = m << 1 | bit;
        symbol >>= 1;
      }
    }
    /**
     * Reverse encode range
     */
    reverseEncodeRange(startIndex, numBitLevels, symbol) {
      let bit, m = 1;
      for (let i2 = 0; i2 < numBitLevels; ++i2) {
        bit = symbol & 1;
        this.encodeBit(this._posEncoders, startIndex + m, bit);
        m = m << 1 | bit;
        symbol >>= 1;
      }
    }
    /**
     * Write end marker
     */
    writeEndMarker(positionState) {
      this.encodeBit(this._isMatch, (this._state << 4) + positionState, 1);
      this.encodeBit(this._isRep, this._state, 0);
      this._state = this._state < 7 ? 7 : 10;
      this.encodeLength(this._lenEncoder, 0, positionState);
      const posSlot = 63;
      const lenToPosState = getLenToPosState(2);
      this.encodeBitTree(this._posSlotEncoder[lenToPosState], posSlot);
      this.encodeDirectBits(67108863, 26);
      this.reverseEncode(15);
    }
    /**
     * Encode length with price table update
     */
    encodeLengthWithPriceUpdate(encoder, symbol, posState) {
      encoder.encodeWithUpdate(symbol, posState, this);
    }
    /**
     * Shift low helper (proper implementation) - public method for external access
     */
    shiftLow() {
      const rangeEncoder = this._rangeEncoder;
      const lowHi = Number(rangeEncoder.low >> 32n & 0xffffffffn);
      const lowLow = Number(rangeEncoder.low & 0xffffffffn);
      if (lowHi != 0 || lowLow < 4278190080) {
        rangeEncoder.position += BigInt(rangeEncoder.cacheSize);
        let temp = rangeEncoder.cache;
        do {
          this.writeToStream(rangeEncoder.stream, temp + lowHi);
          temp = 255;
        } while ((rangeEncoder.cacheSize -= 1) != 0);
        rangeEncoder.cache = lowLow >>> 24 & 255;
      }
      rangeEncoder.cacheSize += 1;
      rangeEncoder.low = BigInt(lowLow & 16777215) << 8n;
    }
    /**
     * Write byte to stream
     */
    writeToStream(stream, b) {
      if (!stream)
        return;
      stream.writeByte(b << 24 >> 24);
    }
    initRangeEncoder() {
      this._rangeEncoder.position = 0n;
      this._rangeEncoder.low = 0n;
      this._rangeEncoder.rrange = -1;
      this._rangeEncoder.cacheSize = 1;
      this._rangeEncoder.cache = 0;
    }
    /**
     * Fill alignment prices for position alignment encoder
     */
    fillAlignPrices() {
      for (let i2 = 0; i2 < 16; ++i2) {
        this._alignPrices[i2] = this.reverseGetPrice(this._posAlignEncoder, i2);
      }
      this._alignPriceCount = 0;
    }
    /**
     * Fill distance prices for position encoders
     */
    fillDistancesPrices() {
      let baseVal, bitTreeEncoder, footerBits, posSlot, st, st2;
      for (let i2 = 4; i2 < 128; ++i2) {
        posSlot = this.getPosSlot(i2);
        footerBits = (posSlot >> 1) - 1;
        baseVal = (2 | posSlot & 1) << footerBits;
        this.tempPrices[i2] = this.reverseGetPriceArray(this._posEncoders, baseVal - posSlot - 1, footerBits, i2 - baseVal);
      }
      for (let lenToPosState = 0; lenToPosState < 4; ++lenToPosState) {
        bitTreeEncoder = this._posSlotEncoder[lenToPosState];
        st = lenToPosState << 6;
        for (posSlot = 0; posSlot < this._distTableSize; posSlot += 1) {
          this._posSlotPrices[st + posSlot] = this.getEncoderBitTreePrice(bitTreeEncoder, posSlot);
        }
        for (posSlot = 14; posSlot < this._distTableSize; posSlot += 1) {
          this._posSlotPrices[st + posSlot] += (posSlot >> 1) - 1 - 4 << 6;
        }
        st2 = lenToPosState * 128;
        for (let i2 = 0; i2 < 4; ++i2) {
          this._distancesPrices[st2 + i2] = this._posSlotPrices[st + i2];
        }
        for (let i2 = 4; i2 < 128; ++i2) {
          this._distancesPrices[st2 + i2] = this._posSlotPrices[st + this.getPosSlot(i2)] + this.tempPrices[i2];
        }
      }
      this._matchPriceCount = 0;
    }
    /**
     * Get position slot for a distance value
     */
    getPosSlot(pos) {
      if (pos < 2048) {
        return G_FAST_POS[pos];
      }
      if (pos < 2097152) {
        return G_FAST_POS[pos >> 10] + 20;
      }
      return G_FAST_POS[pos >> 20] + 40;
    }
    /**
     * Get reverse price for bit tree encoder
     */
    reverseGetPrice(encoder, symbol) {
      let bit, m = 1, price = 0;
      for (let i2 = encoder.numBitLevels; i2 != 0; i2 -= 1) {
        bit = symbol & 1;
        symbol >>>= 1;
        price += this.getPrice(encoder.models[m], bit);
        m = m << 1 | bit;
      }
      return price;
    }
    /**
     * Get reverse price for array of models
     */
    reverseGetPriceArray(models, startIndex, numBitLevels, symbol) {
      let bit, m = 1, price = 0;
      for (let i2 = numBitLevels; i2 != 0; i2 -= 1) {
        bit = symbol & 1;
        symbol >>>= 1;
        price += PROB_PRICES[((models[startIndex + m] - bit ^ -bit) & 2047) >>> 2];
        m = m << 1 | bit;
      }
      return price;
    }
    /**
     * Get price for probability model (optimized)
     */
    getPrice(prob, symbol) {
      return getBitPrice(prob, symbol);
    }
    /**
     * Get price for bit tree encoder
     */
    getEncoderBitTreePrice(encoder, symbol) {
      return getBitTreePrice(encoder, symbol);
    }
    /**
     * Create encoder optimization structures (optimized)
     */
    createEncoderStructures() {
      this._optimum = [];
      for (let i2 = 0; i2 < 4096; i2++) {
        this._optimum[i2] = {};
      }
      for (let i2 = 0; i2 < 4096; ++i2) {
        this._optimum[i2] = {};
      }
      this._posSlotEncoder = new Array(4);
      for (let i2 = 0; i2 < 4; ++i2) {
        this._posSlotEncoder[i2] = createBitTree(6);
      }
    }
    /**
     * Get literal encoder subcoder (utility method)
     */
    getSubCoderUtility(pos, prevByte) {
      const posBits = pos & this._literalEncoder.posMask;
      const posShifted = posBits << this._literalEncoder.numPrevBits;
      const prevByteShift = 8 - this._literalEncoder.numPrevBits;
      const prevByteBits = (prevByte & 255) >>> prevByteShift;
      const coderIndex = posShifted + prevByteBits;
      return this._literalEncoder.coders[coderIndex];
    }
    // ── Encoding orchestration methods (moved from LZMA) ──
    makeAsChar(optimum) {
      optimum.backPrev = -1;
      optimum.prev1IsChar = 0;
    }
    makeAsShortRep(optimum) {
      optimum.backPrev = 0;
      optimum.prev1IsChar = 0;
    }
    releaseMFStream() {
      if (this._matchFinder && this._needReleaseMFStream) {
        this._matchFinder._stream = null;
        this._needReleaseMFStream = 0;
      }
    }
    releaseStreams() {
      this.releaseMFStream();
      this._rangeEncoder.stream = null;
    }
    getProcessedSizeAdd() {
      return BigInt(this._rangeEncoder.cacheSize) + this._rangeEncoder.position + 4n;
    }
    getSubCoder(pos, prevByte) {
      const subCoder = this._literalEncoder.getSubCoder(pos, prevByte);
      return { decoders: subCoder.decoders };
    }
    getLiteralPrice(encoder, matchMode, matchByte, symbol) {
      let bit, context = 1, i2 = 7, matchBit, price = 0;
      if (matchMode) {
        for (; i2 >= 0; --i2) {
          matchBit = matchByte >> i2 & 1;
          bit = symbol >> i2 & 1;
          price += getBitPrice(encoder.decoders[(1 + matchBit << 8) + context], bit);
          context = context << 1 | bit;
          if (matchBit != bit) {
            --i2;
            break;
          }
        }
      }
      for (; i2 >= 0; --i2) {
        bit = symbol >> i2 & 1;
        price += getBitPrice(encoder.decoders[context], bit);
        context = context << 1 | bit;
      }
      return price;
    }
    getPosLenPrice(pos, len, posState) {
      let price, lenToPosState = getLenToPosState(len);
      if (pos < 128) {
        price = this._distancesPrices[lenToPosState * 128 + pos];
      } else {
        const position = (lenToPosState << 6) + this.getPosSlot2(pos);
        price = this._posSlotPrices[position] + this._alignPrices[pos & 15];
      }
      return price + this._lenEncoder.getPrice(len - 2, posState);
    }
    getPureRepPrice(repIndex, state, posState) {
      let price;
      if (!repIndex) {
        price = PROB_PRICES[this._isRepG0[state] >>> 2];
        price += PROB_PRICES[2048 - this._isRep0Long[(state << 4) + posState] >>> 2];
      } else {
        price = PROB_PRICES[2048 - this._isRepG0[state] >>> 2];
        if (repIndex == 1) {
          price += PROB_PRICES[this._isRepG1[state] >>> 2];
        } else {
          price += PROB_PRICES[2048 - this._isRepG1[state] >>> 2];
          price += getBitPrice(this._isRepG2[state], repIndex - 2);
        }
      }
      return price;
    }
    getRepLen1Price(posState) {
      const repG0Price = PROB_PRICES[this._isRepG0[this._state] >>> 2];
      const rep0LongPrice = PROB_PRICES[this._isRep0Long[(this._state << 4) + posState] >>> 2];
      return repG0Price + rep0LongPrice;
    }
    getPosSlot2(pos) {
      if (pos < 131072) {
        return G_FAST_POS[pos >> 6] + 12;
      }
      if (pos < 134217728) {
        return G_FAST_POS[pos >> 16] + 32;
      }
      return G_FAST_POS[pos >> 26] + 52;
    }
    movePosHelper(num) {
      if (num > 0) {
        this._matchFinder.skip(num);
        this._additionalOffset += num;
      }
    }
    readMatchDistances() {
      let lenRes = 0;
      this._numDistancePairs = this._matchFinder.getMatches(this._matchDistances);
      if (this._numDistancePairs > 0) {
        lenRes = this._matchDistances[this._numDistancePairs - 2];
        if (lenRes == this._numFastBytes) {
          lenRes += this._matchFinder.getMatchLen(lenRes - 1, this._matchDistances[this._numDistancePairs - 1], 273 - lenRes);
        }
      }
      this._additionalOffset += 1;
      return lenRes;
    }
    flushEncoding(nowPos) {
      this.releaseMFStream();
      this.writeEndMarker(nowPos & this._posStateMask);
      for (let i2 = 0; i2 < 5; ++i2) {
        this.shiftLow();
      }
    }
    backward(cur) {
      let backCur, backMem, posMem, posPrev;
      this._optimumEndIndex = cur;
      posMem = this._optimum[cur].posPrev;
      backMem = this._optimum[cur].backPrev;
      do {
        if (this._optimum[cur].prev1IsChar) {
          this.makeAsChar(this._optimum[posMem]);
          this._optimum[posMem].posPrev = posMem - 1;
          if (this._optimum[cur].prev2) {
            this._optimum[posMem - 1].prev1IsChar = 0;
            this._optimum[posMem - 1].posPrev = this._optimum[cur].posPrev2;
            this._optimum[posMem - 1].backPrev = this._optimum[cur].backPrev2;
          }
        }
        posPrev = posMem;
        backCur = backMem;
        backMem = this._optimum[posPrev].backPrev;
        posMem = this._optimum[posPrev].posPrev;
        this._optimum[posPrev].backPrev = backCur;
        this._optimum[posPrev].posPrev = cur;
        cur = posPrev;
      } while (cur > 0);
      this.backRes = this._optimum[0].backPrev;
      this._optimumCurrentIndex = this._optimum[0].posPrev;
      return this._optimumCurrentIndex;
    }
    getOptimumLength(position) {
      let cur, curAnd1Price, curAndLenCharPrice, curAndLenPrice, curBack, curPrice, currentByte, distance, len, lenEnd, lenMain, lenTest, lenTest2, lenTestTemp, matchByte, matchPrice, newLen, nextIsChar, nextMatchPrice, nextOptimum, nextRepMatchPrice, normalMatchPrice, numAvailableBytes, numAvailableBytesFull, numDistancePairs, offs, offset, opt, optimum, pos, posPrev, posState, posStateNext, price_4, repIndex, repLen, repMatchPrice, repMaxIndex, shortRepPrice, startLen, state, state2, t, price, price_0, price_1, price_2, price_3, lenRes;
      if (this._optimumEndIndex != this._optimumCurrentIndex) {
        lenRes = this._optimum[this._optimumCurrentIndex].posPrev - this._optimumCurrentIndex;
        this.backRes = this._optimum[this._optimumCurrentIndex].backPrev;
        this._optimumCurrentIndex = this._optimum[this._optimumCurrentIndex].posPrev;
        return lenRes;
      }
      this._optimumCurrentIndex = this._optimumEndIndex = 0;
      if (this._longestMatchWasFound) {
        lenMain = this._longestMatchLength;
        this._longestMatchWasFound = 0;
      } else {
        lenMain = this.readMatchDistances();
      }
      numDistancePairs = this._numDistancePairs;
      numAvailableBytes = this._matchFinder.getNumAvailableBytes() + 1;
      if (numAvailableBytes < 2) {
        this.backRes = -1;
        return 1;
      }
      if (numAvailableBytes > 273) {
        numAvailableBytes = 273;
      }
      repMaxIndex = 0;
      for (let i2 = 0; i2 < 4; ++i2) {
        this.reps[i2] = this._repDistances[i2];
        this.repLens[i2] = this._matchFinder.getMatchLen(-1, this.reps[i2], 273);
        if (this.repLens[i2] > this.repLens[repMaxIndex]) {
          repMaxIndex = i2;
        }
      }
      if (this.repLens[repMaxIndex] >= this._numFastBytes) {
        this.backRes = repMaxIndex;
        lenRes = this.repLens[repMaxIndex];
        this.movePosHelper(lenRes - 1);
        return lenRes;
      }
      if (lenMain >= this._numFastBytes) {
        this.backRes = this._matchDistances[numDistancePairs - 1] + 4;
        this.movePosHelper(lenMain - 1);
        return lenMain;
      }
      currentByte = this._matchFinder.getIndexByte(-1);
      matchByte = this._matchFinder.getIndexByte(-this._repDistances[0] - 1 - 1);
      if (lenMain < 2 && currentByte != matchByte && this.repLens[repMaxIndex] < 2) {
        this.backRes = -1;
        return 1;
      }
      this._optimum[0].state = this._state;
      posState = position & this._posStateMask;
      this._optimum[1].price = PROB_PRICES[this._isMatch[(this._state << 4) + posState] >>> 2] + this.getLiteralPrice(this.getSubCoder(position, this._previousByte), this._state >= 7, matchByte, currentByte);
      this.makeAsChar(this._optimum[1]);
      matchPrice = PROB_PRICES[2048 - this._isMatch[(this._state << 4) + posState] >>> 2];
      repMatchPrice = matchPrice + PROB_PRICES[2048 - this._isRep[this._state] >>> 2];
      if (matchByte == currentByte) {
        shortRepPrice = repMatchPrice + this.getRepLen1Price(posState);
        if (shortRepPrice < this._optimum[1].price) {
          this._optimum[1].price = shortRepPrice;
          this.makeAsShortRep(this._optimum[1]);
        }
      }
      lenEnd = lenMain >= this.repLens[repMaxIndex] ? lenMain : this.repLens[repMaxIndex];
      if (lenEnd < 2) {
        this.backRes = this._optimum[1].backPrev;
        return 1;
      }
      this._optimum[1].posPrev = 0;
      this._optimum[0].backs0 = this.reps[0];
      this._optimum[0].backs1 = this.reps[1];
      this._optimum[0].backs2 = this.reps[2];
      this._optimum[0].backs3 = this.reps[3];
      len = lenEnd;
      do {
        this._optimum[len].price = INFINITY_PRICE;
        len -= 1;
      } while (len >= 2);
      for (let i2 = 0; i2 < 4; ++i2) {
        repLen = this.repLens[i2];
        if (repLen < 2) {
          continue;
        }
        price_4 = repMatchPrice + this.getPureRepPrice(i2, this._state, posState);
        do {
          curAndLenPrice = price_4 + this._repMatchLenEncoder.getPrice(repLen - 2, posState);
          optimum = this._optimum[repLen];
          if (curAndLenPrice < optimum.price) {
            optimum.price = curAndLenPrice;
            optimum.posPrev = 0;
            optimum.backPrev = i2;
            optimum.prev1IsChar = 0;
          }
        } while ((repLen -= 1) >= 2);
      }
      normalMatchPrice = matchPrice + PROB_PRICES[this._isRep[this._state] >>> 2];
      len = this.repLens[0] >= 2 ? this.repLens[0] + 1 : 2;
      if (len <= lenMain) {
        offs = 0;
        while (len > this._matchDistances[offs]) {
          offs += 2;
        }
        for (; ; len += 1) {
          distance = this._matchDistances[offs + 1];
          curAndLenPrice = normalMatchPrice + this.getPosLenPrice(distance, len, posState);
          optimum = this._optimum[len];
          if (curAndLenPrice < optimum.price) {
            optimum.price = curAndLenPrice;
            optimum.posPrev = 0;
            optimum.backPrev = distance + 4;
            optimum.prev1IsChar = 0;
          }
          if (len == this._matchDistances[offs]) {
            offs += 2;
            if (offs == numDistancePairs) {
              break;
            }
          }
        }
      }
      cur = 0;
      while (1) {
        ++cur;
        if (cur == lenEnd) {
          return this.backward(cur);
        }
        newLen = this.readMatchDistances();
        numDistancePairs = this._numDistancePairs;
        if (newLen >= this._numFastBytes) {
          this._longestMatchLength = newLen;
          this._longestMatchWasFound = 1;
          return this.backward(cur);
        }
        position += 1;
        posPrev = this._optimum[cur].posPrev;
        if (this._optimum[cur].prev1IsChar) {
          posPrev -= 1;
          if (this._optimum[cur].prev2) {
            state = this._optimum[this._optimum[cur].posPrev2].state;
            if (this._optimum[cur].backPrev2 < 4) {
              state = state < 7 ? 8 : 11;
            } else {
              state = state < 7 ? 7 : 10;
            }
          } else {
            state = this._optimum[posPrev].state;
          }
          state = stateUpdateChar(state);
        } else {
          state = this._optimum[posPrev].state;
        }
        if (posPrev == cur - 1) {
          if (!this._optimum[cur].backPrev) {
            state = state < 7 ? 9 : 11;
          } else {
            state = stateUpdateChar(state);
          }
        } else {
          if (this._optimum[cur].prev1IsChar && this._optimum[cur].prev2) {
            posPrev = this._optimum[cur].posPrev2;
            pos = this._optimum[cur].backPrev2;
            state = state < 7 ? 8 : 11;
          } else {
            pos = this._optimum[cur].backPrev;
            if (pos < 4) {
              state = state < 7 ? 8 : 11;
            } else {
              state = state < 7 ? 7 : 10;
            }
          }
          opt = this._optimum[posPrev];
          if (pos < 4) {
            if (!pos) {
              this.reps[0] = opt.backs0;
              this.reps[1] = opt.backs1;
              this.reps[2] = opt.backs2;
              this.reps[3] = opt.backs3;
            } else if (pos == 1) {
              this.reps[0] = opt.backs1;
              this.reps[1] = opt.backs0;
              this.reps[2] = opt.backs2;
              this.reps[3] = opt.backs3;
            } else if (pos == 2) {
              this.reps[0] = opt.backs2;
              this.reps[1] = opt.backs0;
              this.reps[2] = opt.backs1;
              this.reps[3] = opt.backs3;
            } else {
              this.reps[0] = opt.backs3;
              this.reps[1] = opt.backs0;
              this.reps[2] = opt.backs1;
              this.reps[3] = opt.backs2;
            }
          } else {
            this.reps[0] = pos - 4;
            this.reps[1] = opt.backs0;
            this.reps[2] = opt.backs1;
            this.reps[3] = opt.backs2;
          }
        }
        this._optimum[cur].state = state;
        this._optimum[cur].backs0 = this.reps[0];
        this._optimum[cur].backs1 = this.reps[1];
        this._optimum[cur].backs2 = this.reps[2];
        this._optimum[cur].backs3 = this.reps[3];
        curPrice = this._optimum[cur].price;
        currentByte = this._matchFinder.getIndexByte(-1);
        matchByte = this._matchFinder.getIndexByte(-this.reps[0] - 1 - 1);
        posState = position & this._posStateMask;
        curAnd1Price = curPrice + PROB_PRICES[this._isMatch[(state << 4) + posState] >>> 2] + this.getLiteralPrice(this.getSubCoder(position, this._matchFinder.getIndexByte(-2)), state >= 7, matchByte, currentByte);
        nextOptimum = this._optimum[cur + 1];
        nextIsChar = 0;
        if (curAnd1Price < nextOptimum.price) {
          nextOptimum.price = curAnd1Price;
          nextOptimum.posPrev = cur;
          nextOptimum.backPrev = -1;
          nextOptimum.prev1IsChar = 0;
          nextIsChar = 1;
        }
        matchPrice = curPrice + PROB_PRICES[2048 - this._isMatch[(state << 4) + posState] >>> 2];
        repMatchPrice = matchPrice + PROB_PRICES[2048 - this._isRep[state] >>> 2];
        if (matchByte == currentByte && !(nextOptimum.posPrev < cur && !nextOptimum.backPrev)) {
          shortRepPrice = repMatchPrice + (PROB_PRICES[this._isRepG0[state] >>> 2] + PROB_PRICES[this._isRep0Long[(state << 4) + posState] >>> 2]);
          if (shortRepPrice <= nextOptimum.price) {
            nextOptimum.price = shortRepPrice;
            nextOptimum.posPrev = cur;
            nextOptimum.backPrev = 0;
            nextOptimum.prev1IsChar = 0;
            nextIsChar = 1;
          }
        }
        numAvailableBytesFull = this._matchFinder.getNumAvailableBytes() + 1;
        numAvailableBytesFull = 4095 - cur < numAvailableBytesFull ? 4095 - cur : numAvailableBytesFull;
        numAvailableBytes = numAvailableBytesFull;
        if (numAvailableBytes < 2) {
          continue;
        }
        if (numAvailableBytes > this._numFastBytes) {
          numAvailableBytes = this._numFastBytes;
        }
        if (!nextIsChar && matchByte != currentByte) {
          t = Math.min(numAvailableBytesFull - 1, this._numFastBytes);
          lenTest2 = this._matchFinder.getMatchLen(0, this.reps[0], t);
          if (lenTest2 >= 2) {
            state2 = stateUpdateChar(state);
            posStateNext = position + 1 & this._posStateMask;
            nextRepMatchPrice = curAnd1Price + PROB_PRICES[2048 - this._isMatch[(state2 << 4) + posStateNext] >>> 2] + PROB_PRICES[2048 - this._isRep[state2] >>> 2];
            offset = cur + 1 + lenTest2;
            while (lenEnd < offset) {
              this._optimum[lenEnd += 1].price = INFINITY_PRICE;
            }
            curAndLenPrice = nextRepMatchPrice + (price = this._repMatchLenEncoder.getPrice(lenTest2 - 2, posStateNext), price + this.getPureRepPrice(0, state2, posStateNext));
            optimum = this._optimum[offset];
            if (curAndLenPrice < optimum.price) {
              optimum.price = curAndLenPrice;
              optimum.posPrev = cur + 1;
              optimum.backPrev = 0;
              optimum.prev1IsChar = 1;
              optimum.prev2 = 0;
            }
          }
        }
        startLen = 2;
        for (repIndex = 0; repIndex < 4; ++repIndex) {
          lenTest = this._matchFinder.getMatchLen(-1, this.reps[repIndex], numAvailableBytes);
          if (lenTest < 2) {
            continue;
          }
          lenTestTemp = lenTest;
          do {
            while (lenEnd < cur + lenTest) {
              this._optimum[lenEnd += 1].price = INFINITY_PRICE;
            }
            curAndLenPrice = repMatchPrice + (price_0 = this._repMatchLenEncoder.getPrice(lenTest - 2, posState), price_0 + this.getPureRepPrice(repIndex, state, posState));
            optimum = this._optimum[cur + lenTest];
            if (curAndLenPrice < optimum.price) {
              optimum.price = curAndLenPrice;
              optimum.posPrev = cur;
              optimum.backPrev = repIndex;
              optimum.prev1IsChar = 0;
            }
          } while ((lenTest -= 1) >= 2);
          lenTest = lenTestTemp;
          if (!repIndex) {
            startLen = lenTest + 1;
          }
          if (lenTest < numAvailableBytesFull) {
            t = Math.min(numAvailableBytesFull - 1 - lenTest, this._numFastBytes);
            lenTest2 = this._matchFinder.getMatchLen(lenTest, this.reps[repIndex], t);
            if (lenTest2 >= 2) {
              state2 = state < 7 ? 8 : 11;
              posStateNext = position + lenTest & this._posStateMask;
              curAndLenCharPrice = repMatchPrice + (price_1 = this._repMatchLenEncoder.getPrice(lenTest - 2, posState), price_1 + this.getPureRepPrice(repIndex, state, posState)) + PROB_PRICES[this._isMatch[(state2 << 4) + posStateNext] >>> 2] + this.getLiteralPrice(this.getSubCoder(position + lenTest, this._matchFinder.getIndexByte(lenTest - 1 - 1)), true, this._matchFinder.getIndexByte(lenTest - 1 - (this.reps[repIndex] + 1)), this._matchFinder.getIndexByte(lenTest - 1));
              state2 = stateUpdateChar(state2);
              posStateNext = position + lenTest + 1 & this._posStateMask;
              nextMatchPrice = curAndLenCharPrice + PROB_PRICES[2048 - this._isMatch[(state2 << 4) + posStateNext] >>> 2];
              nextRepMatchPrice = nextMatchPrice + PROB_PRICES[2048 - this._isRep[state2] >>> 2];
              offset = lenTest + 1 + lenTest2;
              while (lenEnd < cur + offset) {
                this._optimum[lenEnd += 1].price = INFINITY_PRICE;
              }
              curAndLenPrice = nextRepMatchPrice + (price_2 = this._repMatchLenEncoder.getPrice(lenTest2 - 2, posStateNext), price_2 + this.getPureRepPrice(0, state2, posStateNext));
              optimum = this._optimum[cur + offset];
              if (curAndLenPrice < optimum.price) {
                optimum.price = curAndLenPrice;
                optimum.posPrev = cur + lenTest + 1;
                optimum.backPrev = 0;
                optimum.prev1IsChar = 1;
                optimum.prev2 = 1;
                optimum.posPrev2 = cur;
                optimum.backPrev2 = repIndex;
              }
            }
          }
        }
        if (newLen > numAvailableBytes) {
          newLen = numAvailableBytes;
          for (numDistancePairs = 0; newLen > this._matchDistances[numDistancePairs]; numDistancePairs += 2) {
          }
          this._matchDistances[numDistancePairs] = newLen;
          numDistancePairs += 2;
        }
        if (newLen >= startLen) {
          normalMatchPrice = matchPrice + PROB_PRICES[this._isRep[state] >>> 2];
          while (lenEnd < cur + newLen) {
            this._optimum[lenEnd += 1].price = INFINITY_PRICE;
          }
          offs = 0;
          while (startLen > this._matchDistances[offs]) {
            offs += 2;
          }
          for (lenTest = startLen; ; lenTest += 1) {
            curBack = this._matchDistances[offs + 1];
            curAndLenPrice = normalMatchPrice + this.getPosLenPrice(curBack, lenTest, posState);
            optimum = this._optimum[cur + lenTest];
            if (curAndLenPrice < optimum.price) {
              optimum.price = curAndLenPrice;
              optimum.posPrev = cur;
              optimum.backPrev = curBack + 4;
              optimum.prev1IsChar = 0;
            }
            if (lenTest == this._matchDistances[offs]) {
              if (lenTest < numAvailableBytesFull) {
                t = Math.min(numAvailableBytesFull - 1 - lenTest, this._numFastBytes);
                lenTest2 = this._matchFinder.getMatchLen(lenTest, curBack, t);
                if (lenTest2 >= 2) {
                  state2 = state < 7 ? 7 : 10;
                  posStateNext = position + lenTest & this._posStateMask;
                  curAndLenCharPrice = curAndLenPrice + PROB_PRICES[this._isMatch[(state2 << 4) + posStateNext] >>> 2] + this.getLiteralPrice(this.getSubCoder(position + lenTest, this._matchFinder.getIndexByte(lenTest - 1 - 1)), true, this._matchFinder.getIndexByte(lenTest - (curBack + 1) - 1), this._matchFinder.getIndexByte(lenTest - 1));
                  state2 = stateUpdateChar(state2);
                  posStateNext = position + lenTest + 1 & this._posStateMask;
                  nextMatchPrice = curAndLenCharPrice + PROB_PRICES[2048 - this._isMatch[(state2 << 4) + posStateNext] >>> 2];
                  nextRepMatchPrice = nextMatchPrice + PROB_PRICES[2048 - this._isRep[state2] >>> 2];
                  offset = lenTest + 1 + lenTest2;
                  while (lenEnd < cur + offset) {
                    this._optimum[lenEnd += 1].price = INFINITY_PRICE;
                  }
                  curAndLenPrice = nextRepMatchPrice + (price_3 = this._repMatchLenEncoder.getPrice(lenTest2 - 2, posStateNext), price_3 + this.getPureRepPrice(0, state2, posStateNext));
                  optimum = this._optimum[cur + offset];
                  if (curAndLenPrice < optimum.price) {
                    optimum.price = curAndLenPrice;
                    optimum.posPrev = cur + lenTest + 1;
                    optimum.backPrev = 0;
                    optimum.prev1IsChar = 1;
                    optimum.prev2 = 1;
                    optimum.posPrev2 = cur;
                    optimum.backPrev2 = curBack + 4;
                  }
                }
              }
              offs += 2;
              if (offs == numDistancePairs) {
                break;
              }
            }
          }
        }
      }
      return 1;
    }
    codeOneBlock() {
      let baseVal, complexState, curByte, distance, footerBits, len, lenToPosState, matchByte, pos, posReduced, posSlot, posState, progressPosValuePrev, subCoder;
      this.processedInSize[0] = 0n;
      this.processedOutSize[0] = 0n;
      this.finished[0] = 1;
      progressPosValuePrev = this.nowPos64;
      if (this._inStream) {
        this._matchFinder._stream = this._inStream;
        this._matchFinder.init();
        this._needReleaseMFStream = 1;
        this._inStream = null;
      }
      if (this._finished) {
        return;
      }
      this._finished = 1;
      if (this.nowPos64 === 0n) {
        if (!this._matchFinder.getNumAvailableBytes()) {
          this.flushEncoding(Number(this.nowPos64 & 0xffffffffn));
          return;
        }
        this.readMatchDistances();
        posState = Number(this.nowPos64 & 0xffffffffn) & this._posStateMask;
        this.encodeBit(this._isMatch, (this._state << 4) + posState, 0);
        this._state = stateUpdateChar(this._state);
        curByte = this._matchFinder.getIndexByte(-this._additionalOffset);
        this.encodeLiteral(this.getSubCoder(Number(this.nowPos64 & 0xffffffffn), this._previousByte), curByte);
        this._previousByte = curByte;
        this._additionalOffset -= 1;
        this.nowPos64 += 1n;
      }
      if (!this._matchFinder.getNumAvailableBytes()) {
        this.flushEncoding(Number(this.nowPos64 & 0xffffffffn));
        return;
      }
      while (1) {
        len = this.getOptimumLength(Number(this.nowPos64 & 0xffffffffn));
        pos = this.backRes;
        posState = Number(this.nowPos64 & 0xffffffffn) & this._posStateMask;
        complexState = (this._state << 4) + posState;
        if (len == 1 && pos == -1) {
          this.encodeBit(this._isMatch, complexState, 0);
          curByte = this._matchFinder.getIndexByte(-this._additionalOffset);
          subCoder = this.getSubCoder(Number(this.nowPos64 & 0xffffffffn), this._previousByte);
          if (this._state < 7) {
            this.encodeLiteral(subCoder, curByte);
          } else {
            matchByte = this._matchFinder.getIndexByte(-this._repDistances[0] - 1 - this._additionalOffset);
            this.encodeMatched(subCoder, matchByte, curByte);
          }
          this._previousByte = curByte;
          this._state = stateUpdateChar(this._state);
        } else {
          this.encodeBit(this._isMatch, complexState, 1);
          if (pos < 4) {
            this.encodeBit(this._isRep, this._state, 1);
            if (!pos) {
              this.encodeBit(this._isRepG0, this._state, 0);
              if (len == 1) {
                this.encodeBit(this._isRep0Long, complexState, 0);
              } else {
                this.encodeBit(this._isRep0Long, complexState, 1);
              }
            } else {
              this.encodeBit(this._isRepG0, this._state, 1);
              if (pos == 1) {
                this.encodeBit(this._isRepG1, this._state, 0);
              } else {
                this.encodeBit(this._isRepG1, this._state, 1);
                this.encodeBit(this._isRepG2, this._state, pos - 2);
              }
            }
            if (len == 1) {
              this._state = this._state < 7 ? 9 : 11;
            } else {
              this.encodeLength(this._repMatchLenEncoder, len - 2, posState);
              this._state = this._state < 7 ? 8 : 11;
            }
            distance = this._repDistances[pos];
            if (pos != 0) {
              for (let i2 = pos; i2 >= 1; --i2) {
                this._repDistances[i2] = this._repDistances[i2 - 1];
              }
              this._repDistances[0] = distance;
            }
          } else {
            this.encodeBit(this._isRep, this._state, 0);
            this._state = this._state < 7 ? 7 : 10;
            this.encodeLength(this._lenEncoder, len - 2, posState);
            pos -= 4;
            posSlot = this.getPosSlot(pos);
            lenToPosState = getLenToPosState(len);
            this.encodeBitTree(this._posSlotEncoder[lenToPosState], posSlot);
            if (posSlot >= 4) {
              footerBits = (posSlot >> 1) - 1;
              baseVal = (2 | posSlot & 1) << footerBits;
              posReduced = pos - baseVal;
              if (posSlot < 14) {
                this.reverseEncodeRange(baseVal - posSlot - 1, footerBits, posReduced);
              } else {
                this.encodeDirectBits(posReduced >> 4, footerBits - 4);
                this.reverseEncode(posReduced & 15);
                this._alignPriceCount += 1;
              }
            }
            distance = pos;
            for (let i2 = 3; i2 >= 1; --i2) {
              this._repDistances[i2] = this._repDistances[i2 - 1];
            }
            this._repDistances[0] = distance;
            this._matchPriceCount += 1;
          }
          this._previousByte = this._matchFinder.getIndexByte(len - 1 - this._additionalOffset);
        }
        this._additionalOffset -= len;
        this.nowPos64 += BigInt(len);
        if (!this._additionalOffset) {
          if (this._matchPriceCount >= 128) {
            this.fillDistancesPrices();
          }
          if (this._alignPriceCount >= 16) {
            this.fillAlignPrices();
          }
          this.processedInSize[0] = this.nowPos64;
          this.processedOutSize[0] = this.getProcessedSizeAdd();
          if (!this._matchFinder.getNumAvailableBytes()) {
            this.flushEncoding(Number(this.nowPos64 & 0xffffffffn));
            return;
          }
          if (this.nowPos64 - progressPosValuePrev >= 0x1000n) {
            this._finished = 0;
            this.finished[0] = 0;
            return;
          }
        }
      }
    }
    createMatchFinder() {
      if (!this._matchFinder) {
        const binTree = new BinTreeMatchFinder();
        let numHashBytes = 4;
        if (!this._matchFinderType) {
          numHashBytes = 2;
        }
        binTree.setType(numHashBytes);
        this._matchFinder = binTree;
      }
      this.createLiteralEncoder();
      if (this._dictionarySize == this._dictionarySizePrev && this._numFastBytesPrev == this._numFastBytes) {
        return;
      }
      this._matchFinder.create(this._dictionarySize, this._numFastBytes, 4096, 274);
      this._dictionarySizePrev = this._dictionarySize;
      this._numFastBytesPrev = this._numFastBytes;
    }
    writeHeaderProperties(output) {
      this.properties[0] = (this._posStateBits * 5 + this._numLiteralPosStateBits) * 9 + this._numLiteralContextBits & 255;
      for (let byteIndex = 0; byteIndex < 4; byteIndex++) {
        this.properties[1 + byteIndex] = this._dictionarySize >> 8 * byteIndex & 255;
      }
      for (let i2 = 0; i2 < 5; i2++) {
        output.writeByte(this.properties[i2]);
      }
    }
    initCompression(input, output, len, mode) {
      if (len < -1n) {
        throw new Error("invalid length " + len);
      }
      this.initialize();
      this.configure(mode);
      this.writeHeaderProperties(output);
      for (let i2 = 0; i2 < 64; i2 += 8) {
        output.writeByte(Number(len >> BigInt(i2) & 0xffn) << 24 >> 24);
      }
      this._needReleaseMFStream = 0;
      this._inStream = input;
      this._finished = 0;
      this.createMatchFinder();
      this._rangeEncoder.stream = output;
      this.init();
      this.fillDistancesPrices();
      this.fillAlignPrices();
      this._lenEncoder.setTableSize(this._numFastBytes + 1 - 2);
      this._lenEncoder.updateTables(1 << this._posStateBits);
      this._repMatchLenEncoder.setTableSize(this._numFastBytes + 1 - 2);
      this._repMatchLenEncoder.updateTables(1 << this._posStateBits);
      this.nowPos64 = 0n;
    }
    compress(input, output, mode) {
      this.initCompression(input, output, BigInt(input.count), mode);
      do {
        this.codeOneBlock();
        if (this.finished[0]) {
          this.releaseStreams();
          break;
        }
      } while (true);
    }
  };

  // node_modules/lzma1/lib/streams.js
  var InputBuffer = class {
    constructor(data) {
      __publicField(this, "buf");
      __publicField(this, "pos", 0);
      __publicField(this, "count");
      this.buf = data;
      this.count = data.length;
    }
    readByte() {
      if (this.pos >= this.count)
        return -1;
      return this.buf[this.pos++] & 255;
    }
    readBytes(dest, off, len) {
      if (this.pos >= this.count)
        return -1;
      len = Math.min(len, this.count - this.pos);
      dest.set(this.buf.subarray(this.pos, this.pos + len), off);
      this.pos += len;
      return len;
    }
    get remaining() {
      return this.count - this.pos;
    }
  };
  var OutputBuffer = class {
    constructor(capacity = 32) {
      __publicField(this, "buf");
      __publicField(this, "count", 0);
      this.buf = new Uint8Array(capacity);
    }
    grow(requiredSize) {
      const newSize = Math.max(this.buf.length * 2, requiredSize);
      const newBuf = new Uint8Array(newSize);
      newBuf.set(this.buf.subarray(0, this.count));
      this.buf = newBuf;
    }
    writeByte(b) {
      if (this.count >= this.buf.length) {
        this.grow(this.count + 1);
      }
      this.buf[this.count++] = b;
    }
    writeBytes(src, off, len) {
      const requiredSize = this.count + len;
      if (requiredSize > this.buf.length) {
        this.grow(requiredSize);
      }
      this.buf.set(src.subarray(off, off + len), this.count);
      this.count += len;
    }
    write(buf) {
      this.writeBytes(buf, 0, buf.length);
    }
    toArray() {
      return this.buf.slice(0, this.count);
    }
  };

  // node_modules/lzma1/lib/lzma.js
  var MODES = {
    1: { searchDepth: 16, filterStrength: 64, modeIndex: 0 },
    2: { searchDepth: 20, filterStrength: 64, modeIndex: 0 },
    3: { searchDepth: 19, filterStrength: 64, modeIndex: 1 },
    4: { searchDepth: 20, filterStrength: 64, modeIndex: 1 },
    5: { searchDepth: 21, filterStrength: 128, modeIndex: 1 },
    6: { searchDepth: 22, filterStrength: 128, modeIndex: 1 },
    7: { searchDepth: 23, filterStrength: 128, modeIndex: 1 },
    8: { searchDepth: 24, filterStrength: 255, modeIndex: 1 },
    9: { searchDepth: 25, filterStrength: 255, modeIndex: 1 }
  };
  var _encoder, _decoder, _LZMA_instances, encodeString_fn, decodeUTF8_fn;
  var LZMA = class {
    constructor() {
      __privateAdd(this, _LZMA_instances);
      __privateAdd(this, _encoder, new Encoder());
      __privateAdd(this, _decoder, new Decoder());
    }
    compress(data, mode = 5) {
      const inputData = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
      const output = new OutputBuffer(Math.max(32, Math.ceil(inputData.length * 1.2)));
      const input = new InputBuffer(inputData);
      __privateGet(this, _encoder).compress(input, output, MODES[mode]);
      const result = output.toArray();
      return new Int8Array(result.buffer, result.byteOffset, result.byteLength);
    }
    compressString(data, mode = 5) {
      return this.compress(new Uint8Array(__privateMethod(this, _LZMA_instances, encodeString_fn).call(this, data)), mode);
    }
    decompress(bytearray) {
      const inputData = bytearray instanceof ArrayBuffer ? new Uint8Array(bytearray) : bytearray;
      const output = new OutputBuffer(Math.max(32, inputData.length * 2));
      const input = new InputBuffer(inputData);
      __privateGet(this, _decoder).decompress(input, output);
      return output.toArray();
    }
    decompressString(bytearray) {
      const decodedByteArray = this.decompress(bytearray);
      const result = __privateMethod(this, _LZMA_instances, decodeUTF8_fn).call(this, decodedByteArray);
      if (typeof result === "string") {
        return result;
      }
      return String.fromCharCode(...result);
    }
  };
  _encoder = new WeakMap();
  _decoder = new WeakMap();
  _LZMA_instances = new WeakSet();
  encodeString_fn = function(inputString) {
    const l = inputString.length;
    const chars = [];
    for (let i2 = 0; i2 < l; ++i2) {
      chars[i2] = inputString.charCodeAt(i2);
    }
    const data = [];
    let elen = 0;
    for (let i2 = 0; i2 < l; ++i2) {
      const ch = chars[i2];
      if (ch >= 1 && ch <= 127) {
        data[elen++] = ch << 24 >> 24;
      } else if (!ch || ch >= 128 && ch <= 2047) {
        data[elen++] = (192 | ch >> 6 & 31) << 24 >> 24;
        data[elen++] = (128 | ch & 63) << 24 >> 24;
      } else {
        data[elen++] = (224 | ch >> 12 & 15) << 24 >> 24;
        data[elen++] = (128 | ch >> 6 & 63) << 24 >> 24;
        data[elen++] = (128 | ch & 63) << 24 >> 24;
      }
    }
    return data;
  };
  decodeUTF8_fn = function(utf) {
    let j = 0, x2, y, z, l = utf.length, buf = [], charCodes = [];
    for (let i2 = 0; i2 < l; ++i2, ++j) {
      x2 = utf[i2] & 255;
      if (!(x2 & 128)) {
        if (!x2)
          return utf;
        charCodes[j] = x2;
      } else if ((x2 & 224) == 192) {
        if (i2 + 1 >= l)
          return String.fromCharCode(...utf);
        y = utf[++i2] & 255;
        if ((y & 192) != 128)
          return String.fromCharCode(...utf);
        charCodes[j] = (x2 & 31) << 6 | y & 63;
      } else if ((x2 & 240) == 224) {
        if (i2 + 2 >= l)
          return utf;
        y = utf[++i2] & 255;
        if ((y & 192) != 128)
          return utf;
        z = utf[++i2] & 255;
        if ((z & 192) != 128)
          return utf;
        charCodes[j] = (x2 & 15) << 12 | (y & 63) << 6 | z & 63;
      } else {
        return utf;
      }
      if (j == 16383) {
        buf.push(String.fromCharCode.apply(String, charCodes));
        j = -1;
      }
    }
    if (j > 0) {
      charCodes.length = j;
      buf.push(String.fromCharCode.apply(String, charCodes));
    }
    return buf.join("");
  };

  // node_modules/lzma1/lib/index.js
  function decompress(data) {
    const input = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
    const decompressedData = new LZMA().decompress(input);
    return new Uint8Array(decompressedData);
  }

  // node_modules/unity-asset-reader/dist/index.mjs
  var UnsupportedError = class extends Error {
    constructor(kind, found, hint) {
      super(`unsupported ${kind}: ${found}${hint ? ` (${hint})` : ""}`);
      this.name = "UnsupportedError";
      this.kind = kind;
      this.found = found;
    }
  };
  var CorruptError = class extends Error {
    constructor(message) {
      super(message);
      this.name = "CorruptError";
    }
  };
  var ResourceNotFoundError = class extends Error {
    /**
     * @param path the path as the reference holds it
     * @param fileName its last component; empty when the path names no file,
     *   which upstream readers take to mean the data is inline in the object
     */
    constructor(path, fileName) {
      super(fileName ? `resource file ${fileName} is not loaded (referenced as ${path})` : `resource path "${path}" names no file: the data is inline in the object`);
      this.name = "ResourceNotFoundError";
      this.path = path;
      this.fileName = fileName;
    }
  };
  var MIN_MATCH = 4;
  var NIBBLE_MAX = 15;
  function decompressLz4(src, uncompressedSize) {
    if (!Number.isSafeInteger(uncompressedSize) || uncompressedSize < 0) {
      throw new CorruptError(`LZ4 uncompressed size ${uncompressedSize} is not a byte count`);
    }
    const dst = new Uint8Array(uncompressedSize);
    let srcPos = 0;
    let dstPos = 0;
    const nextByte = () => {
      const byte = src[srcPos++];
      if (byte === void 0) {
        throw new CorruptError(`LZ4 block ends after ${src.length} bytes, mid-sequence`);
      }
      return byte;
    };
    const overflow = (what, count2) => new CorruptError(`LZ4 ${what} of ${count2} bytes at ${dstPos} overflows the ${uncompressedSize}-byte output`);
    const extendLength = (length) => {
      if (length === NIBBLE_MAX) {
        let part;
        do {
          part = nextByte();
          length += part;
        } while (part === 255);
      }
      return length;
    };
    while (srcPos < src.length) {
      const token = nextByte();
      const litCount = extendLength(token >> 4);
      if (srcPos + litCount > src.length) {
        throw new CorruptError(`LZ4 literal run of ${litCount} bytes at ${srcPos} exceeds the ${src.length}-byte block`);
      }
      if (dstPos + litCount > dst.length)
        throw overflow("literal run", litCount);
      dst.set(src.subarray(srcPos, srcPos + litCount), dstPos);
      srcPos += litCount;
      dstPos += litCount;
      if (srcPos >= src.length)
        break;
      const low = nextByte();
      const high = nextByte();
      const offset = low | high << 8;
      const matchCount = extendLength(token & NIBBLE_MAX) + MIN_MATCH;
      if (offset === 0 || offset > dstPos) {
        throw new CorruptError(`LZ4 match offset ${offset} reaches outside the ${dstPos} bytes decoded so far`);
      }
      if (dstPos + matchCount > dst.length)
        throw overflow("match", matchCount);
      let matchPos = dstPos - offset;
      if (matchCount <= offset) {
        dst.set(dst.subarray(matchPos, matchPos + matchCount), dstPos);
        dstPos += matchCount;
      } else {
        for (let i2 = 0; i2 < matchCount; i2++) {
          dst[dstPos++] = dst[matchPos++];
        }
      }
    }
    if (dstPos !== uncompressedSize) {
      throw new CorruptError(`LZ4 decompression error, write ${dstPos} bytes but expected ${uncompressedSize} bytes`);
    }
    return dst;
  }
  var HEADER_SIZE = 13;
  var PROPS_SIZE = 5;
  var MAX_PROPS_BYTE = 224;
  var LZMA1_MAX_PROPS_BYTE = 127;
  function lzmaDecompress(props5, data, uncompressedSize) {
    if (!Number.isSafeInteger(uncompressedSize) || uncompressedSize < 0) {
      throw new CorruptError(`LZMA uncompressed size ${uncompressedSize} is not a byte count`);
    }
    if (props5.length !== PROPS_SIZE) {
      throw new CorruptError(`LZMA properties are ${props5.length} bytes, expected ${PROPS_SIZE}`);
    }
    const packed = props5[0];
    if (packed > MAX_PROPS_BYTE) {
      throw new CorruptError(`LZMA properties byte ${hex8(packed)} is above the largest legal value ${hex8(MAX_PROPS_BYTE)} (lc 8, lp 4, pb 4)`);
    }
    if (packed > LZMA1_MAX_PROPS_BYTE) {
      const lc = packed % 9;
      const rest = Math.floor(packed / 9);
      throw new UnsupportedError("LZMA properties byte", `${hex8(packed)} (lc ${lc}, lp ${rest % 5}, pb ${Math.floor(rest / 5)})`, "the bundled decoder only reads properties below 0x80; open an issue with a sample");
    }
    const container = new Uint8Array(HEADER_SIZE + data.length);
    container.set(props5);
    new DataView(container.buffer).setBigUint64(PROPS_SIZE, BigInt(uncompressedSize), true);
    container.set(data, HEADER_SIZE);
    let out;
    try {
      out = decompress(container);
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause);
      throw new CorruptError(`LZMA stream of ${data.length} bytes failed to decode: ${reason}`);
    }
    if (out.length !== uncompressedSize) {
      throw new CorruptError(`LZMA decompression error, write ${out.length} bytes but expected ${uncompressedSize} bytes`);
    }
    return out;
  }
  function hex8(value) {
    return `0x${value.toString(16).padStart(2, "0")}`;
  }
  var MAX_C_STRING = 32767;
  var utf8;
  function decodeUtf8(bytes) {
    if (!utf8)
      utf8 = new TextDecoder("utf-8", { ignoreBOM: true });
    return utf8.decode(bytes);
  }
  var BinaryReader = class {
    /**
     * @param data bytes to read; kept by reference, never copied
     * @param endian initial byte order, big-endian like upstream's default
     */
    constructor(data, endian = "big") {
      this.offset = 0;
      this.bytes = data;
      this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
      this.little = endian === "little";
    }
    /** Byte order used by every multi-byte read; assignable mid-file. */
    get endian() {
      return this.little ? "little" : "big";
    }
    set endian(value) {
      this.little = value === "little";
    }
    /**
     * Offset of the next byte to read.
     *
     * @throws {RangeError} when set to something that is not a usable offset at
     * all: negative, fractional, or 2^53 and above, which a `number` cannot hold
     * exactly (D9)
     * @throws {CorruptError} when the offset is a fine number but points past the
     * end of the data
     */
    get position() {
      return this.offset;
    }
    set position(value) {
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new RangeError(`offset ${value} is not a whole number in 0..2^53; offsets and sizes are numbers (D9)`);
      }
      if (value > this.bytes.length) {
        throw new CorruptError(`offset ${value} is past the end of ${this.bytes.length} bytes`);
      }
      this.offset = value;
    }
    /** Total number of bytes available to this reader. */
    get length() {
      return this.bytes.length;
    }
    /** Bytes between {@link position} and the end. */
    get remaining() {
      return this.bytes.length - this.offset;
    }
    /** Reads one unsigned byte. @throws {CorruptError} past the end */
    readUInt8() {
      return this.view.getUint8(this.take(1));
    }
    /** Reads one signed byte. @throws {CorruptError} past the end */
    readInt8() {
      return this.view.getInt8(this.take(1));
    }
    /** Reads a 16-bit unsigned integer. @throws {CorruptError} past the end */
    readUInt16() {
      return this.view.getUint16(this.take(2), this.little);
    }
    /** Reads a 16-bit signed integer. @throws {CorruptError} past the end */
    readInt16() {
      return this.view.getInt16(this.take(2), this.little);
    }
    /** Reads a 32-bit unsigned integer. @throws {CorruptError} past the end */
    readUInt32() {
      return this.view.getUint32(this.take(4), this.little);
    }
    /** Reads a 32-bit signed integer. @throws {CorruptError} past the end */
    readInt32() {
      return this.view.getInt32(this.take(4), this.little);
    }
    /**
     * Reads a 64-bit unsigned integer as `bigint` (D9), exact above 2^53.
     *
     * @throws {CorruptError} past the end
     */
    readUInt64() {
      return this.view.getBigUint64(this.take(8), this.little);
    }
    /**
     * Reads a 64-bit signed integer as `bigint` (D9), exact above 2^53.
     *
     * @throws {CorruptError} past the end
     */
    readInt64() {
      return this.view.getBigInt64(this.take(8), this.little);
    }
    /** Reads a 32-bit float. @throws {CorruptError} past the end */
    readFloat32() {
      return this.view.getFloat32(this.take(4), this.little);
    }
    /** Reads a 64-bit float. @throws {CorruptError} past the end */
    readFloat64() {
      return this.view.getFloat64(this.take(8), this.little);
    }
    /**
     * Reads `count` bytes as a zero-copy view aliasing the input buffer (R7).
     *
     * Writing through the returned view writes through to the input, and the view
     * keeps the whole input buffer alive; copy it if you need either avoided.
     *
     * @param count how many bytes to take
     * @returns a `subarray`, never a `slice`
     * @throws {RangeError} when `count` is negative or not an integer below 2^53
     * @throws {CorruptError} when fewer than `count` bytes remain
     */
    readBytes(count2) {
      if (!Number.isSafeInteger(count2) || count2 < 0) {
        throw new RangeError(`byte count ${count2} is not an integer in 0..2^53`);
      }
      const start = this.take(count2);
      return this.bytes.subarray(start, start + count2);
    }
    /**
     * Reads `count` bytes as UTF-8 text, without a terminator or a length prefix
     * (upstream `Encoding.UTF8.GetString(reader.ReadBytes(count))`).
     *
     * Used by the containers that store a path as an explicit length followed by
     * that many bytes, such as `WebFile`.
     *
     * @param count how many bytes of text to take
     * @throws {RangeError} when `count` is negative or not an integer below 2^53
     * @throws {CorruptError} when fewer than `count` bytes remain
     */
    readString(count2) {
      return decodeUtf8(this.readBytes(count2));
    }
    /**
     * Skips padding up to the next multiple of `alignment` (upstream
     * `AlignStream`, default 4).
     *
     * Unlike upstream, which can leave a stream position past its end, this stops
     * at the end of the data: there is no padding beyond it, and the next read
     * reports the truncation instead.
     *
     * @param alignment boundary in bytes, positive
     * @throws {RangeError} when `alignment` is not a positive integer
     */
    align(alignment = 4) {
      if (!Number.isInteger(alignment) || alignment < 1) {
        throw new RangeError(`alignment ${alignment} is not a positive integer`);
      }
      const mod = this.offset % alignment;
      if (mod !== 0) {
        this.offset = Math.min(this.offset + (alignment - mod), this.bytes.length);
      }
    }
    /**
     * Reads Unity's length-prefixed string: an `Int32` byte count, that many
     * UTF-8 bytes, then padding to the next 4-byte boundary (upstream
     * `ReadAlignedString`).
     *
     * A length that is zero, negative or longer than what remains yields `""` and
     * still aligns, as upstream does - Unity writes such lengths for empty fields.
     *
     * @throws {CorruptError} when the length prefix itself runs past the end
     */
    readAlignedString() {
      const length = this.readInt32();
      let result = "";
      if (length > 0 && length <= this.remaining) {
        result = decodeUtf8(this.readBytes(length));
      }
      this.align(4);
      return result;
    }
    /**
     * Reads a NUL-terminated UTF-8 C string (upstream `ReadStringToNull`).
     *
     * The terminator is consumed when found. Hitting `maxLength` or the end of
     * the data stops without one, matching upstream rather than throwing.
     *
     * @param maxLength most bytes of text to accept, excluding the terminator
     * @returns the text, without the terminator
     */
    readStringToNull(maxLength = MAX_C_STRING) {
      const start = this.offset;
      const limit2 = Math.min(this.bytes.length, start + Math.max(maxLength, 0));
      let end = start;
      while (end < limit2 && this.bytes[end] !== 0)
        end++;
      const text = decodeUtf8(this.bytes.subarray(start, end));
      this.offset = end < limit2 && this.bytes[end] === 0 ? end + 1 : end;
      return text;
    }
    /**
     * Reserves `size` bytes and advances past them.
     *
     * @returns the offset the caller should read from
     */
    take(size) {
      const start = this.offset;
      if (size > this.bytes.length - start) {
        throw new CorruptError(`read of ${size} bytes at offset ${start} runs past the end: ${this.bytes.length - start} of ${this.bytes.length} bytes remain`);
      }
      this.offset = start + size;
      return start;
    }
  };
  var SIGNATURE_MAX_LENGTH$2 = 20;
  var UNCOMPRESSED_DATA_HASH_SIZE = 16;
  var ArchiveFlags = {
    /** Low six bits: which codec compressed the blocks info. */
    CompressionTypeMask: 63,
    /** Blocks info sits at the end of the file instead of after the header. */
    BlocksInfoAtTheEnd: 128,
    /**
     * 2020.3.34 / 2021.3.2 / 2022.1.1 and later: the data blocks start on a
     * 16-byte boundary. Older editors wrote the same bit to mean "uses
     * AssetBundle encryption"; {@link usesOldArchiveFlags} tells the two apart.
     */
    BlockInfoNeedPaddingAtStart: 512,
    /**
     * AssetBundle encryption on a 2020.3.34 / 2021.3.2 / 2022.1.1 or later
     * bundle: Unity moved the bit from 0x400 to 0x1000, and UnityCN builds reuse
     * 0x400 for their own scheme, so both are refused. The composite is UnityPy's
     * (`ArchiveFlags.UsesAssetBundleEncryption = 0x1400`); AssetStudio's own enum
     * stops at `UnityCNEncryption = 0x400`.
     */
    EncryptionMask: 5120,
    /**
     * The same on an older bundle, where 0x200 is the encryption bit
     * (UnityPy `ArchiveFlagsOld.UsesAssetBundleEncryption`). 0x400 and 0x1000
     * stay in the mask: neither has another meaning in that editor range, and
     * dropping them would turn bundles this reader refuses today into bundles it
     * hands to the codecs.
     */
    OldEncryptionMask: 5632
  };
  var BLOCK_COMPRESSION_TYPE_MASK = 63;
  var LEGACY_HASH_SIZE = 16;
  var LZMA_PROPS_SIZE = 5;
  var LEGACY_LZMA_HEADER_SIZE = LZMA_PROPS_SIZE + 8;
  var COMPRESSION_NAMES = ["none", "LZMA", "LZ4", "LZ4HC", "LZHAM", "zstd"];
  var CompressionType = {
    None: 0,
    Lzma: 1,
    Lz4: 2,
    Lz4HC: 3
  };
  var MAX_BLOCKS_BYTES = 2147483647;
  function readBundle(data) {
    const reader = new BinaryReader(data, "big");
    const base = {
      signature: reader.readStringToNull(SIGNATURE_MAX_LENGTH$2),
      version: reader.readUInt32(),
      unityVersion: reader.readStringToNull(),
      unityRevision: reader.readStringToNull()
    };
    if (base.signature === "UnityArchive") {
      throw new UnsupportedError("container", base.signature, "no upstream implementation to port");
    }
    const legacy = base.signature === "UnityWeb" || base.signature === "UnityRaw";
    if (!legacy && base.signature !== "UnityFS") {
      throw new UnsupportedError("container", base.signature || "(none)", "not a Unity bundle");
    }
    return legacy && base.version !== 6 ? readLegacyBundle(reader, base) : readArchiveBundle(reader, base, legacy);
  }
  function readArchiveBundle(reader, base, legacy) {
    const header = {
      ...base,
      size: toSize(reader.readInt64(), "bundle size"),
      compressedBlocksInfoSize: reader.readUInt32(),
      uncompressedBlocksInfoSize: reader.readUInt32(),
      flags: reader.readUInt32()
    };
    if (legacy)
      reader.readUInt8();
    const version = parseVersion(header.unityRevision);
    const mask = usesOldArchiveFlags(version) ? ArchiveFlags.OldEncryptionMask : ArchiveFlags.EncryptionMask;
    const encryption = header.flags & mask;
    if (encryption !== 0) {
      throw new UnsupportedError("archive flag", `0x${encryption.toString(16)}`, "the archive is encrypted");
    }
    if (namesNoEditor(version) && (header.flags & ArchiveFlags.BlockInfoNeedPaddingAtStart) !== 0) {
      return readStrippedPadded(reader, header, version);
    }
    const { blocks, nodes } = readBlocksInfoAndDirectory(reader, header, version);
    const blocksData = readBlocks(reader, blocks);
    return { header, blocks, files: readFiles(nodes, blocksData) };
  }
  function readStrippedPadded(reader, header, version) {
    let layout;
    try {
      layout = readBlocksInfoAndDirectory(reader, header, version);
      let end = reader.position;
      for (const block of layout.blocks)
        end += block.compressedSize;
      const atTheEnd = (header.flags & ArchiveFlags.BlocksInfoAtTheEnd) !== 0;
      const expected = header.size - (atTheEnd ? header.compressedBlocksInfoSize : 0);
      if (end !== expected) {
        throw new CorruptError(`data blocks end at ${end} but the header puts the end at ${expected}`);
      }
    } catch (error) {
      if (!(error instanceof CorruptError))
        throw error;
      throw new UnsupportedError("archive flag", "0x200", `revision "${header.unityRevision}" names no editor and the bundle does not read with 0x200 as block padding (${error.message}); before 2020.3.34 / 2021.3.2 / 2022.1.1 the bit meant AssetBundle encryption`);
    }
    return {
      header,
      blocks: layout.blocks,
      files: readFiles(layout.nodes, readBlocks(reader, layout.blocks))
    };
  }
  function readLegacyBundle(reader, base) {
    if (base.version >= 4) {
      reader.readBytes(LEGACY_HASH_SIZE);
      reader.readUInt32();
    }
    reader.readUInt32();
    const headerSize = reader.readUInt32();
    reader.readUInt32();
    let compressedSize;
    for (let i2 = count(reader.readInt32(), "level"); i2 > 0; i2--) {
      compressedSize = reader.readUInt32();
      reader.readUInt32();
    }
    if (compressedSize === void 0) {
      throw new CorruptError("legacy bundle declares no levels, so it holds no files");
    }
    if (base.version >= 2)
      reader.readUInt32();
    if (base.version >= 3)
      reader.readUInt32();
    const header = {
      ...base,
      size: headerSize,
      // This layout has no blocks info and no flags word: the one level holds the
      // directory and the file data together. Upstream leaves the three fields at
      // zero rather than inventing values for them, and so does this.
      compressedBlocksInfoSize: 0,
      uncompressedBlocksInfoSize: 0,
      flags: 0
    };
    reader.position = headerSize;
    const stored = reader.readBytes(compressedSize);
    const blocksData = base.signature === "UnityWeb" ? decompressLegacyLzma(stored) : stored;
    const info = new BinaryReader(blocksData, "big");
    const nodes = [];
    for (let i2 = count(info.readInt32(), "directory node"); i2 > 0; i2--) {
      nodes.push({
        path: info.readStringToNull(),
        offset: info.readUInt32(),
        size: info.readUInt32(),
        flags: 0
      });
    }
    return { header, blocks: [], files: readFiles(nodes, blocksData) };
  }
  function decompressLegacyLzma(stream) {
    const head = new BinaryReader(stream, "little");
    const props = head.readBytes(LZMA_PROPS_SIZE);
    const size = toSize(head.readUInt64(), "legacy LZMA uncompressed size");
    if (size > MAX_BLOCKS_BYTES) {
      throw new UnsupportedError("bundle size", size, `above the ${MAX_BLOCKS_BYTES} byte buffer limit`);
    }
    return lzmaDecompress(props, stream.subarray(LEGACY_LZMA_HEADER_SIZE), size);
  }
  function readBlocksInfoAndDirectory(reader, header, version) {
    if (header.version >= 7 || version[0] === 2019 && !isBefore(version, 2019, 4, 15)) {
      reader.align(16);
    }
    const start = reader.position;
    let blocksInfoBytes;
    if ((header.flags & ArchiveFlags.BlocksInfoAtTheEnd) !== 0) {
      const infoStart = reader.length - header.compressedBlocksInfoSize;
      if (infoStart < start) {
        throw new CorruptError(`blocks info of ${header.compressedBlocksInfoSize} bytes does not fit before the end of ${reader.length} bytes`);
      }
      reader.position = infoStart;
      blocksInfoBytes = reader.readBytes(header.compressedBlocksInfoSize);
      reader.position = start;
    } else {
      blocksInfoBytes = reader.readBytes(header.compressedBlocksInfoSize);
    }
    const info = new BinaryReader(decompress2(header.flags & ArchiveFlags.CompressionTypeMask, blocksInfoBytes, header.uncompressedBlocksInfoSize, "blocks info"), "big");
    info.readBytes(UNCOMPRESSED_DATA_HASH_SIZE);
    const blocks = [];
    for (let i2 = count(info.readInt32(), "storage block"); i2 > 0; i2--) {
      blocks.push({
        uncompressedSize: info.readUInt32(),
        compressedSize: info.readUInt32(),
        flags: info.readUInt16()
      });
    }
    const nodes = [];
    for (let i2 = count(info.readInt32(), "directory node"); i2 > 0; i2--) {
      nodes.push({
        offset: toSize(info.readInt64(), "node offset"),
        size: toSize(info.readInt64(), "node size"),
        flags: info.readUInt32(),
        path: info.readStringToNull()
      });
    }
    if (!usesOldArchiveFlags(version) && (header.flags & ArchiveFlags.BlockInfoNeedPaddingAtStart) !== 0) {
      reader.align(16);
    }
    return { blocks, nodes };
  }
  function readBlocks(reader, blocks) {
    let total = 0;
    for (const block of blocks)
      total += block.uncompressedSize;
    if (total > MAX_BLOCKS_BYTES) {
      throw new UnsupportedError("bundle size", total, `above the ${MAX_BLOCKS_BYTES} byte buffer limit`);
    }
    const blocksData = new Uint8Array(total);
    let written = 0;
    for (let i2 = 0; i2 < blocks.length; i2++) {
      const block = blocks[i2];
      const chunk2 = decompress2(block.flags & BLOCK_COMPRESSION_TYPE_MASK, reader.readBytes(block.compressedSize), block.uncompressedSize, `block ${i2}`);
      blocksData.set(chunk2, written);
      written += block.uncompressedSize;
    }
    return blocksData;
  }
  function readFiles(nodes, blocksData) {
    return nodes.map((node) => {
      const end = node.offset + node.size;
      if (end > blocksData.length) {
        throw new CorruptError(`node "${node.path}" ends at ${end} but the bundle holds ${blocksData.length} bytes of blocks`);
      }
      return { path: node.path, data: blocksData.subarray(node.offset, end), flags: node.flags };
    });
  }
  function decompress2(type, src, uncompressedSize, where) {
    const out = decode(type, src, uncompressedSize);
    if (out.length !== uncompressedSize) {
      throw new CorruptError(`${where} wrote ${out.length} bytes but expected ${uncompressedSize} bytes`);
    }
    return out;
  }
  function decode(type, src, uncompressedSize) {
    switch (type) {
      case CompressionType.None:
        return src;
      case CompressionType.Lzma:
        return lzmaDecompress(src.subarray(0, LZMA_PROPS_SIZE), src.subarray(LZMA_PROPS_SIZE), uncompressedSize);
      // LZ4HC only changes how the compressor searches; the blocks decode
      // identically, so there is no separate path (plan §1).
      case CompressionType.Lz4:
      case CompressionType.Lz4HC:
        return decompressLz4(src, uncompressedSize);
      default:
        throw new UnsupportedError("compression type", COMPRESSION_NAMES[type] ?? type);
    }
  }
  function parseVersion(revision) {
    const parsed = [0, 0, 0];
    let part = 0;
    let value = -1;
    for (let i2 = 0; i2 < revision.length && part < parsed.length; i2++) {
      const digit = revision.charCodeAt(i2) - 48;
      if (digit >= 0 && digit <= 9) {
        value = (value < 0 ? 0 : value) * 10 + digit;
      } else if (value >= 0) {
        parsed[part++] = value;
        value = -1;
      }
    }
    if (value >= 0 && part < parsed.length)
      parsed[part] = value;
    return parsed;
  }
  function namesNoEditor(version) {
    return version[0] === 0;
  }
  function isBefore(version, major, minor, build) {
    if (version[0] !== major)
      return version[0] < major;
    if (version[1] !== minor)
      return version[1] < minor;
    return version[2] < build;
  }
  function usesOldArchiveFlags(version) {
    switch (version[0]) {
      case 0:
        return false;
      case 2020:
        return isBefore(version, 2020, 3, 34);
      case 2021:
        return isBefore(version, 2021, 3, 2);
      case 2022:
        return isBefore(version, 2022, 1, 1);
      default:
        return version[0] < 2020;
    }
  }
  function toSize(value, what) {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new CorruptError(`${what} ${value} is not a byte count below 2^53`);
    }
    return Number(value);
  }
  function count(value, what) {
    if (value < 0)
      throw new CorruptError(`${what} count ${value} is negative`);
    return value;
  }
  var UNSUPPORTED = {
    UnityArchive: "no upstream implementation to port",
    brotli: "no brotli decoder",
    zip: "extract the archive first",
    resource: "raw asset bytes, not a container"
  };
  var SIGNATURE_MAX_LENGTH$1 = 20;
  var GZIP_MAGIC = [31, 139];
  var BROTLI_MAGIC = [98, 114, 111, 116, 108, 105];
  var BROTLI_MAGIC_OFFSET = 32;
  var ZIP_MAGIC = [80, 75, 3, 4];
  var ZIP_SPANNED_MAGIC = [80, 75, 7, 8];
  var SERIALIZED_MIN_LENGTH = 20;
  var SERIALIZED_LARGE_MIN_LENGTH = 48;
  function hasMagic(data, magic, offset = 0) {
    return data.length >= offset + magic.length && magic.every((byte, i2) => data[offset + i2] === byte);
  }
  function readSignature(data) {
    let end = 0;
    while (end < SIGNATURE_MAX_LENGTH$1 && end < data.length && data[end] !== 0)
      end++;
    return String.fromCharCode(...data.subarray(0, end));
  }
  function isSerializedFile(data) {
    const length = data.length;
    if (length < SERIALIZED_MIN_LENGTH)
      return false;
    const view2 = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let fileSize = BigInt(view2.getUint32(4));
    const version = view2.getUint32(8);
    let dataOffset = BigInt(view2.getUint32(12));
    if (version >= 22) {
      if (length < SERIALIZED_LARGE_MIN_LENGTH)
        return false;
      fileSize = view2.getBigInt64(24);
      dataOffset = view2.getBigInt64(32);
    }
    if (fileSize !== BigInt(length))
      return false;
    return dataOffset <= BigInt(length);
  }
  function detectFileType(data) {
    switch (readSignature(data)) {
      case "UnityFS":
        return "UnityFS";
      case "UnityWeb":
        return "UnityWeb";
      case "UnityRaw":
        return "UnityRaw";
      case "UnityArchive":
        return "UnityArchive";
      case "UnityWebData1.0":
        return "UnityWebData";
    }
    if (hasMagic(data, GZIP_MAGIC))
      return "gzip";
    if (hasMagic(data, BROTLI_MAGIC, BROTLI_MAGIC_OFFSET))
      return "brotli";
    if (isSerializedFile(data))
      return "serialized";
    if (hasMagic(data, ZIP_MAGIC) || hasMagic(data, ZIP_SPANNED_MAGIC))
      return "zip";
    return "resource";
  }
  function detectContainer(data) {
    const type = detectFileType(data);
    if (isUnsupported(type))
      throw new UnsupportedError("container", type, UNSUPPORTED[type]);
    return type;
  }
  function isUnsupported(type) {
    return type in UNSUPPORTED;
  }
  var SIGNATURE = "UnityWebData1.0";
  var SIGNATURE_MAX_LENGTH = 20;
  function readWebFile(data) {
    const reader = new BinaryReader(data, "little");
    const signature = reader.readStringToNull(SIGNATURE_MAX_LENGTH);
    if (signature !== SIGNATURE) {
      throw new UnsupportedError("container", signature || "(none)", `expected ${SIGNATURE}`);
    }
    const headerLength = reader.readInt32();
    if (headerLength < reader.position) {
      throw new CorruptError(`web file header of ${headerLength} bytes ends before its own ${reader.position} byte signature`);
    }
    const files = [];
    while (reader.position < headerLength) {
      const offset = reader.readInt32();
      const length = reader.readInt32();
      const pathLength = reader.readInt32();
      if (pathLength < 0) {
        throw new CorruptError(`web file path length ${pathLength} is negative`);
      }
      const path = reader.readString(pathLength);
      files.push({ path, data: cut(data, path, offset, length), flags: 0 });
    }
    return { signature, files };
  }
  function cut(data, path, offset, length) {
    const end = offset + length;
    if (offset < 0 || length < 0 || end > data.length) {
      throw new CorruptError(`web file "${path}" spans ${offset}..${end} but the file holds ${data.length} bytes`);
    }
    return data.subarray(offset, end);
  }
  var table;
  function makeTable() {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++)
        c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  }
  function crc32(bytes, start = 0, end = bytes.length) {
    const t = table ?? (table = makeTable());
    let crc = 4294967295;
    for (let i2 = start; i2 < end; i2++)
      crc = t[(crc ^ bytes[i2]) & 255] ^ crc >>> 8;
    return (crc ^ 4294967295) >>> 0;
  }
  var BuildTarget = {
    NoTarget: -2,
    AnyPlayer: -1,
    ValidPlayer: 1,
    StandaloneOSX: 2,
    StandaloneOSXPPC: 3,
    StandaloneOSXIntel: 4,
    StandaloneWindows: 5,
    WebPlayer: 6,
    WebPlayerStreamed: 7,
    Wii: 8,
    iOS: 9,
    PS3: 10,
    XBOX360: 11,
    Broadcom: 12,
    Android: 13,
    StandaloneGLESEmu: 14,
    StandaloneGLES20Emu: 15,
    NaCl: 16,
    StandaloneLinux: 17,
    FlashPlayer: 18,
    StandaloneWindows64: 19,
    WebGL: 20,
    WSAPlayer: 21,
    StandaloneLinux64: 24,
    StandaloneLinuxUniversal: 25,
    WP8Player: 26,
    StandaloneOSXIntel64: 27,
    BlackBerry: 28,
    Tizen: 29,
    PSP2: 30,
    PS4: 31,
    PSM: 32,
    XboxOne: 33,
    SamsungTV: 34,
    N3DS: 35,
    WiiU: 36,
    tvOS: 37,
    Switch: 38,
    Lumin: 39,
    Stadia: 40,
    CloudRendering: 41,
    GameCoreXboxSeries: 42,
    GameCoreXboxOne: 43,
    PS5: 44,
    EmbeddedLinux: 45,
    QNX: 46,
    UnknownPlatform: 9999
  };
  var KNOWN = new Set(Object.values(BuildTarget));
  function toBuildTarget(value) {
    return KNOWN.has(value) ? value : BuildTarget.UnknownPlatform;
  }
  var SerializedFileFormatVersion = {
    /** Upstream's marker for "too old to read"; nothing below 2 is parsed. */
    Unsupported: 1,
    Unknown_2: 2,
    Unknown_3: 3,
    /** 1.2.0 to 2.0.0 */
    Unknown_5: 5,
    /** 2.1.0 to 2.6.1 */
    Unknown_6: 6,
    /** 3.0.0b */
    Unknown_7: 7,
    /** 3.0.0 to 3.4.2 */
    Unknown_8: 8,
    /** 3.5.0 to 4.7.2 */
    Unknown_9: 9,
    /** 5.0.0aunk1 */
    Unknown_10: 10,
    /** 5.0.0aunk2 */
    HasScriptTypeIndex: 11,
    /** 5.0.0aunk3 */
    Unknown_12: 12,
    /** 5.0.0aunk4 */
    HasTypeTreeHashes: 13,
    /** 5.0.0unk */
    Unknown_14: 14,
    /** 5.0.1 to 5.4.0 */
    SupportsStrippedObject: 15,
    /** 5.5.0a */
    RefactoredClassId: 16,
    /** 5.5.0unk to 2018.4 */
    RefactorTypeData: 17,
    /** 2019.1a */
    RefactorShareableTypeTreeData: 18,
    /** 2019.1unk */
    TypeTreeNodeWithTypeFlags: 19,
    /** 2019.2 */
    SupportsRefObject: 20,
    /** 2019.3 to 2019.4 */
    StoresTypeDependencies: 21,
    /** 2020.1 to 6000.5 */
    LargeFilesSupport: 22,
    /** 6000.6+: content hash, serialized blob size and mhtt header (UnityPy). */
    TypeTreeWithHeader: 23
  };
  var ClassID = {
    UnknownType: -1,
    Object: 0,
    GameObject: 1,
    Component: 2,
    LevelGameManager: 3,
    Transform: 4,
    TimeManager: 5,
    GlobalGameManager: 6,
    Behaviour: 8,
    GameManager: 9,
    AudioManager: 11,
    ParticleAnimator: 12,
    InputManager: 13,
    EllipsoidParticleEmitter: 15,
    Pipeline: 17,
    EditorExtension: 18,
    Physics2DSettings: 19,
    Camera: 20,
    Material: 21,
    MeshRenderer: 23,
    Renderer: 25,
    ParticleRenderer: 26,
    Texture: 27,
    Texture2D: 28,
    OcclusionCullingSettings: 29,
    GraphicsSettings: 30,
    MeshFilter: 33,
    OcclusionPortal: 41,
    Mesh: 43,
    Skybox: 45,
    QualitySettings: 47,
    Shader: 48,
    TextAsset: 49,
    Rigidbody2D: 50,
    Physics2DManager: 51,
    Collider2D: 53,
    Rigidbody: 54,
    PhysicsManager: 55,
    Collider: 56,
    Joint: 57,
    CircleCollider2D: 58,
    HingeJoint: 59,
    PolygonCollider2D: 60,
    BoxCollider2D: 61,
    PhysicsMaterial2D: 62,
    MeshCollider: 64,
    BoxCollider: 65,
    CompositeCollider2D: 66,
    EdgeCollider2D: 68,
    CapsuleCollider2D: 70,
    ComputeShader: 72,
    AnimationClip: 74,
    ConstantForce: 75,
    WorldParticleCollider: 76,
    TagManager: 78,
    AudioListener: 81,
    AudioSource: 82,
    AudioClip: 83,
    RenderTexture: 84,
    CustomRenderTexture: 86,
    MeshParticleEmitter: 87,
    ParticleEmitter: 88,
    Cubemap: 89,
    Avatar: 90,
    AnimatorController: 91,
    GUILayer: 92,
    RuntimeAnimatorController: 93,
    ScriptMapper: 94,
    Animator: 95,
    TrailRenderer: 96,
    DelayedCallManager: 98,
    TextMesh: 102,
    RenderSettings: 104,
    Light: 108,
    CGProgram: 109,
    BaseAnimationTrack: 110,
    Animation: 111,
    MonoBehaviour: 114,
    MonoScript: 115,
    MonoManager: 116,
    Texture3D: 117,
    NewAnimationTrack: 118,
    Projector: 119,
    LineRenderer: 120,
    Flare: 121,
    Halo: 122,
    LensFlare: 123,
    FlareLayer: 124,
    HaloLayer: 125,
    NavMeshAreas: 126,
    NavMeshProjectSettings: 126,
    HaloManager: 127,
    Font: 128,
    PlayerSettings: 129,
    NamedObject: 130,
    GUITexture: 131,
    GUIText: 132,
    GUIElement: 133,
    PhysicMaterial: 134,
    SphereCollider: 135,
    CapsuleCollider: 136,
    SkinnedMeshRenderer: 137,
    FixedJoint: 138,
    RaycastCollider: 140,
    BuildSettings: 141,
    AssetBundle: 142,
    CharacterController: 143,
    CharacterJoint: 144,
    SpringJoint: 145,
    WheelCollider: 146,
    ResourceManager: 147,
    NetworkView: 148,
    NetworkManager: 149,
    PreloadData: 150,
    MovieTexture: 152,
    ConfigurableJoint: 153,
    TerrainCollider: 154,
    MasterServerInterface: 155,
    TerrainData: 156,
    LightmapSettings: 157,
    WebCamTexture: 158,
    EditorSettings: 159,
    InteractiveCloth: 160,
    ClothRenderer: 161,
    EditorUserSettings: 162,
    SkinnedCloth: 163,
    AudioReverbFilter: 164,
    AudioHighPassFilter: 165,
    AudioChorusFilter: 166,
    AudioReverbZone: 167,
    AudioEchoFilter: 168,
    AudioLowPassFilter: 169,
    AudioDistortionFilter: 170,
    SparseTexture: 171,
    AudioBehaviour: 180,
    AudioFilter: 181,
    WindZone: 182,
    Cloth: 183,
    SubstanceArchive: 184,
    ProceduralMaterial: 185,
    ProceduralTexture: 186,
    Texture2DArray: 187,
    CubemapArray: 188,
    OffMeshLink: 191,
    OcclusionArea: 192,
    Tree: 193,
    NavMeshObsolete: 194,
    NavMeshAgent: 195,
    NavMeshSettings: 196,
    LightProbesLegacy: 197,
    ParticleSystem: 198,
    ParticleSystemRenderer: 199,
    ShaderVariantCollection: 200,
    LODGroup: 205,
    BlendTree: 206,
    Motion: 207,
    NavMeshObstacle: 208,
    SortingGroup: 210,
    SpriteRenderer: 212,
    Sprite: 213,
    CachedSpriteAtlas: 214,
    ReflectionProbe: 215,
    ReflectionProbes: 216,
    Terrain: 218,
    LightProbeGroup: 220,
    AnimatorOverrideController: 221,
    CanvasRenderer: 222,
    Canvas: 223,
    RectTransform: 224,
    CanvasGroup: 225,
    BillboardAsset: 226,
    BillboardRenderer: 227,
    SpeedTreeWindAsset: 228,
    AnchoredJoint2D: 229,
    Joint2D: 230,
    SpringJoint2D: 231,
    DistanceJoint2D: 232,
    HingeJoint2D: 233,
    SliderJoint2D: 234,
    WheelJoint2D: 235,
    ClusterInputManager: 236,
    BaseVideoTexture: 237,
    NavMeshData: 238,
    AudioMixer: 240,
    AudioMixerController: 241,
    AudioMixerGroupController: 243,
    AudioMixerEffectController: 244,
    AudioMixerSnapshotController: 245,
    PhysicsUpdateBehaviour2D: 246,
    ConstantForce2D: 247,
    Effector2D: 248,
    AreaEffector2D: 249,
    PointEffector2D: 250,
    PlatformEffector2D: 251,
    SurfaceEffector2D: 252,
    BuoyancyEffector2D: 253,
    RelativeJoint2D: 254,
    FixedJoint2D: 255,
    FrictionJoint2D: 256,
    TargetJoint2D: 257,
    LightProbes: 258,
    LightProbeProxyVolume: 259,
    SampleClip: 271,
    AudioMixerSnapshot: 272,
    AudioMixerGroup: 273,
    NScreenBridge: 280,
    AssetBundleManifest: 290,
    UnityAdsManager: 292,
    RuntimeInitializeOnLoadManager: 300,
    CloudWebServicesManager: 301,
    UnityAnalyticsManager: 303,
    CrashReportManager: 304,
    PerformanceReportingManager: 305,
    UnityConnectSettings: 310,
    AvatarMask: 319,
    PlayableDirector: 320,
    VideoPlayer: 328,
    VideoClip: 329,
    ParticleSystemForceField: 330,
    SpriteMask: 331,
    WorldAnchor: 362,
    OcclusionCullingData: 363,
    MiHoYoGrassData: 601,
    MiHoYoGrassBlock: 603,
    MiHoYoGrassLand: 602,
    MiHoYoVegetationInteractor: 604,
    MiHoYoWindParameterConfigurator: 605,
    MiHoYoGrassGlobalConfigurator: 606,
    SmallestEditorClassID: 1e3,
    PrefabInstance: 1001,
    EditorExtensionImpl: 1002,
    AssetImporter: 1003,
    AssetDatabaseV1: 1004,
    Mesh3DSImporter: 1005,
    TextureImporter: 1006,
    ShaderImporter: 1007,
    ComputeShaderImporter: 1008,
    AudioImporter: 1020,
    HierarchyState: 1026,
    GUIDSerializer: 1027,
    AssetMetaData: 1028,
    DefaultAsset: 1029,
    DefaultImporter: 1030,
    TextScriptImporter: 1031,
    SceneAsset: 1032,
    NativeFormatImporter: 1034,
    MonoImporter: 1035,
    AssetServerCache: 1037,
    LibraryAssetImporter: 1038,
    ModelImporter: 1040,
    FBXImporter: 1041,
    TrueTypeFontImporter: 1042,
    MovieImporter: 1044,
    EditorBuildSettings: 1045,
    DDSImporter: 1046,
    InspectorExpandedState: 1048,
    AnnotationManager: 1049,
    PluginImporter: 1050,
    EditorUserBuildSettings: 1051,
    PVRImporter: 1052,
    ASTCImporter: 1053,
    KTXImporter: 1054,
    IHVImageFormatImporter: 1055,
    AnimatorStateTransition: 1101,
    AnimatorState: 1102,
    HumanTemplate: 1105,
    AnimatorStateMachine: 1107,
    PreviewAnimationClip: 1108,
    AnimatorTransition: 1109,
    SpeedTreeImporter: 1110,
    AnimatorTransitionBase: 1111,
    SubstanceImporter: 1112,
    LightmapParameters: 1113,
    LightingDataAsset: 1120,
    GISRaster: 1121,
    GISRasterImporter: 1122,
    CadImporter: 1123,
    SketchUpImporter: 1124,
    BuildReport: 1125,
    PackedAssets: 1126,
    VideoClipImporter: 1127,
    PlaneCullingOccluder: 1201,
    BakedCollisionData: 1202,
    ObjectInstanceCache: 1203,
    MiHoYoLodLoader: 1204,
    LODLevel: 1205,
    MiHoYoLodMeshGroup: 1206,
    MiHoYoInstanceColor: 1207,
    MiHoYoBinData: 1208,
    IndexObject: 1210,
    MiHoYoTextureStreamingPreloader: 1211,
    ActivationLogComponent: 2e3,
    MonoObject: 100003,
    Collision: 100004,
    Vector3f: 100005,
    RootMotionData: 100006,
    Collision2D: 100007,
    AudioMixerLiveUpdateFloat: 100008,
    AudioMixerLiveUpdateBool: 100009,
    Polygon2D: 100010,
    TilemapCollider2D: 19719996,
    AssetImporterLog: 41386430,
    VFXRenderer: 73398921,
    SerializableManagedRefTestClass: 76251197,
    Grid: 156049354,
    ScenesUsingAssets: 156483287,
    ArticulationBody: 171741748,
    Preset: 181963792,
    EmptyObject: 277625683,
    IConstraint: 285090594,
    TestObjectWithSpecialLayoutOne: 293259124,
    AssemblyDefinitionReferenceImporter: 294290339,
    SiblingDerived: 334799969,
    TestObjectWithSerializedMapStringNonAlignedStruct: 342846651,
    SubDerived: 367388927,
    AssetImportInProgressProxy: 369655926,
    PluginBuildInfo: 382020655,
    EditorProjectAccess: 426301858,
    PrefabImporter: 468431735,
    TestObjectWithSerializedArray: 478637458,
    TestObjectWithSerializedAnimationCurve: 478637459,
    TilemapRenderer: 483693784,
    ScriptableCamera: 488575907,
    SpriteAtlasAsset: 612988286,
    SpriteAtlasDatabase: 638013454,
    AudioBuildInfo: 641289076,
    CachedSpriteAtlasRuntimeData: 644342135,
    RendererFake: 646504946,
    AssemblyDefinitionReferenceAsset: 662584278,
    BuiltAssetBundleInfoSet: 668709126,
    SpriteAtlas: 687078895,
    RayTracingShaderImporter: 747330370,
    RayTracingShader: 825902497,
    LightingSettings: 850595691,
    PlatformModuleSetup: 877146078,
    VersionControlSettings: 890905787,
    AimConstraint: 895512359,
    VFXManager: 937362698,
    VisualEffectSubgraph: 994735392,
    VisualEffectSubgraphOperator: 994735403,
    VisualEffectSubgraphBlock: 994735404,
    LocalizationImporter: 1027052791,
    Derived: 1091556383,
    PropertyModificationsTargetTestObject: 1111377672,
    ReferencesArtifactGenerator: 1114811875,
    AssemblyDefinitionAsset: 1152215463,
    SceneVisibilityState: 1154873562,
    LookAtConstraint: 1183024399,
    SpriteAtlasImporter: 1210832254,
    MultiArtifactTestImporter: 1223240404,
    GameObjectRecorder: 1268269756,
    LightingDataAssetParent: 1325145578,
    PresetManager: 1386491679,
    TestObjectWithSpecialLayoutTwo: 1392443030,
    StreamingManager: 1403656975,
    LowerResBlitTexture: 1480428607,
    StreamingController: 1542919678,
    RenderPassAttachment: 1571458007,
    TestObjectVectorPairStringBool: 1628831178,
    GridLayout: 1742807556,
    AssemblyDefinitionImporter: 1766753193,
    ParentConstraint: 1773428102,
    FakeComponent: 1803986026,
    PositionConstraint: 1818360608,
    RotationConstraint: 1818360609,
    ScaleConstraint: 1818360610,
    Tilemap: 1839735485,
    PackageManifest: 1896753125,
    PackageManifestImporter: 1896753126,
    TerrainLayer: 1953259897,
    SpriteShapeRenderer: 1971053207,
    NativeObjectType: 1977754360,
    TestObjectWithSerializedMapStringBool: 1981279845,
    SerializableManagedHost: 1995898324,
    VisualEffectAsset: 2058629509,
    VisualEffectImporter: 2058629510,
    VisualEffectResource: 2058629511,
    VisualEffectObject: 2059678085,
    VisualEffect: 2083052967,
    LocalizationAsset: 2083778819,
    ScriptedImporter: 2089858483
  };
  var NAMES = new Map(Object.entries(ClassID).map(([name, id]) => [id, name]));
  function classIdName(classId) {
    return NAMES.get(classId);
  }
  function readObject(reader) {
    reader.position = 0;
    if (reader.platform !== BuildTarget.NoTarget)
      return {};
    return { m_ObjectHideFlags: reader.readUInt32() };
  }
  function readPPtr(reader) {
    const m_FileID = reader.readInt32();
    const m_PathID = reader.format < SerializedFileFormatVersion.Unknown_14 ? BigInt(reader.readInt32()) : reader.readInt64();
    return { m_FileID, m_PathID };
  }
  function resolvePPtr(pptr, source, fileNamed) {
    const { m_FileID: fileId, m_PathID: pathId } = pptr;
    if (pathId === 0n || fileId < 0)
      return { status: "null" };
    let target = source;
    if (fileId !== 0) {
      const external = source.file.externals[fileId - 1];
      if (!external)
        return { status: "fileIdOutOfRange" };
      const found = fileNamed(external.fileName);
      if (!found)
        return { status: "fileNotLoaded", fileName: external.fileName };
      target = found;
    }
    const object = target.objects.get(pathId);
    return object ? { status: "found", object } : { status: "objectNotFound", fileName: target.name };
  }
  function atLeast([major, minor, patch], wantMajor, wantMinor, wantPatch = 0) {
    if (major !== wantMajor)
      return major > wantMajor;
    if (minor !== wantMinor)
      return minor > wantMinor;
    return patch >= wantPatch;
  }
  function patchFrom(version, major, minor, patch) {
    return version[0] === major && version[1] === minor && version[2] >= patch;
  }
  function readEditorExtension(reader) {
    const base = readObject(reader);
    if (reader.platform !== BuildTarget.NoTarget)
      return base;
    const { version } = reader;
    if (version.every((part) => part === 0)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: an editor file's prefab pointers depend on the Unity version, and this file does not record one`);
    }
    if (atLeast(version, 2018, 3)) {
      return {
        ...base,
        m_CorrespondingSourceObject: readPPtr(reader),
        m_PrefabInstance: readPPtr(reader),
        m_PrefabAsset: readPPtr(reader)
      };
    }
    if (atLeast(version, 2018, 2)) {
      return {
        ...base,
        m_CorrespondingSourceObject: readPPtr(reader),
        m_PrefabInternal: readPPtr(reader)
      };
    }
    if (atLeast(version, 3, 5)) {
      return { ...base, m_PrefabParentObject: readPPtr(reader), m_PrefabInternal: readPPtr(reader) };
    }
    if (atLeast(version, 3, 4))
      return { ...base, m_ExtensionPtr: readPPtr(reader) };
    throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: no known layout for an editor file's prefab pointers before 3.4`);
  }
  var COMMON_STRINGS = /* @__PURE__ */ new Map([
    [0, "AABB"],
    [5, "AnimationClip"],
    [19, "AnimationCurve"],
    [34, "AnimationState"],
    [49, "Array"],
    [55, "Base"],
    [60, "BitField"],
    [69, "bitset"],
    [76, "bool"],
    [81, "char"],
    [86, "ColorRGBA"],
    [96, "Component"],
    [106, "data"],
    [111, "deque"],
    [117, "double"],
    [124, "dynamic_array"],
    [138, "FastPropertyName"],
    [155, "first"],
    [161, "float"],
    [167, "Font"],
    [172, "GameObject"],
    [183, "Generic Mono"],
    [196, "GradientNEW"],
    [208, "GUID"],
    [213, "GUIStyle"],
    [222, "int"],
    [226, "list"],
    [231, "long long"],
    [241, "map"],
    [245, "Matrix4x4f"],
    [256, "MdFour"],
    [263, "MonoBehaviour"],
    [277, "MonoScript"],
    [288, "m_ByteSize"],
    [299, "m_Curve"],
    [307, "m_EditorClassIdentifier"],
    [331, "m_EditorHideFlags"],
    [349, "m_Enabled"],
    [359, "m_ExtensionPtr"],
    [374, "m_GameObject"],
    [387, "m_Index"],
    [395, "m_IsArray"],
    [405, "m_IsStatic"],
    [416, "m_MetaFlag"],
    [427, "m_Name"],
    [434, "m_ObjectHideFlags"],
    [452, "m_PrefabInternal"],
    [469, "m_PrefabParentObject"],
    [490, "m_Script"],
    [499, "m_StaticEditorFlags"],
    [519, "m_Type"],
    [526, "m_Version"],
    [536, "Object"],
    [543, "pair"],
    [548, "PPtr<Component>"],
    [564, "PPtr<GameObject>"],
    [581, "PPtr<Material>"],
    [596, "PPtr<MonoBehaviour>"],
    [616, "PPtr<MonoScript>"],
    [633, "PPtr<Object>"],
    [646, "PPtr<Prefab>"],
    [659, "PPtr<Sprite>"],
    [672, "PPtr<TextAsset>"],
    [688, "PPtr<Texture>"],
    [702, "PPtr<Texture2D>"],
    [718, "PPtr<Transform>"],
    [734, "Prefab"],
    [741, "Quaternionf"],
    [753, "Rectf"],
    [759, "RectInt"],
    [767, "RectOffset"],
    [778, "second"],
    [785, "set"],
    [789, "short"],
    [795, "size"],
    [800, "SInt16"],
    [807, "SInt32"],
    [814, "SInt64"],
    [821, "SInt8"],
    [827, "staticvector"],
    [840, "string"],
    [847, "TextAsset"],
    [857, "TextMesh"],
    [866, "Texture"],
    [874, "Texture2D"],
    [884, "Transform"],
    [894, "TypelessData"],
    [907, "UInt16"],
    [914, "UInt32"],
    [921, "UInt64"],
    [928, "UInt8"],
    [934, "unsigned int"],
    [947, "unsigned long long"],
    [966, "unsigned short"],
    [981, "vector"],
    [988, "Vector2f"],
    [997, "Vector3f"],
    [1006, "Vector4f"],
    [1015, "m_ScriptingClassIdentifier"],
    [1042, "Gradient"],
    [1051, "Type*"],
    [1057, "int2_storage"],
    [1070, "int3_storage"],
    [1083, "BoundsInt"],
    [1093, "m_CorrespondingSourceObject"],
    [1121, "m_PrefabInstance"],
    [1138, "m_PrefabAsset"],
    [1152, "FileSize"],
    [1161, "Hash128"],
    // Not in AssetStudio: newer editors, as UnityPy 1.25.3 lists them.
    [1169, "RenderingLayerMask"],
    [1188, "fixed_array"],
    [1200, "EntityId"],
    [1209, "LoadableObjectId"],
    [1226, "LoadableSceneId"]
  ]);
  function commonString(offset) {
    return COMMON_STRINGS.get(offset) ?? String(offset);
  }
  var HASH_SIZE = 16;
  var MONO_BEHAVIOUR = 114;
  var COMMON_STRING_FLAG = 2147483648;
  function readSerializedType(reader, format, enableTypeTree, isRefType) {
    const type = {
      classId: reader.readInt32(),
      isStrippedType: false,
      scriptTypeIndex: -1,
      nodes: null,
      stringBuffer: null,
      scriptId: null,
      oldTypeHash: null,
      typeDependencies: null,
      className: null,
      namespace: null,
      assemblyName: null
    };
    if (format >= SerializedFileFormatVersion.RefactoredClassId)
      type.isStrippedType = reader.readUInt8() !== 0;
    if (format >= SerializedFileFormatVersion.RefactorTypeData)
      type.scriptTypeIndex = reader.readInt16();
    if (format >= SerializedFileFormatVersion.HasTypeTreeHashes) {
      const isScript = isRefType && type.scriptTypeIndex >= 0 || format < SerializedFileFormatVersion.RefactoredClassId && type.classId < 0 || format >= SerializedFileFormatVersion.RefactoredClassId && type.classId === MONO_BEHAVIOUR;
      if (isScript)
        type.scriptId = reader.readBytes(HASH_SIZE);
      type.oldTypeHash = reader.readBytes(HASH_SIZE);
    }
    if (!enableTypeTree)
      return type;
    if (format >= SerializedFileFormatVersion.Unknown_12 || format === SerializedFileFormatVersion.Unknown_10) {
      let blobReader = reader;
      let blobOffset = reader.position;
      if (format >= SerializedFileFormatVersion.TypeTreeWithHeader) {
        reader.readBytes(HASH_SIZE);
        const size = readCount(reader, "type tree blob size");
        blobOffset = reader.position;
        blobReader = size === 0 ? null : new BinaryReader(reader.readBytes(size), reader.endian);
      }
      if (blobReader) {
        try {
          const blob = readTypeTreeBlob(blobReader, format);
          if (format >= SerializedFileFormatVersion.TypeTreeWithHeader && blobReader.remaining !== 0) {
            throw new CorruptError(`read ${blobReader.position} bytes, expected ${blobReader.length}`);
          }
          type.nodes = blob.nodes;
          type.stringBuffer = blob.stringBuffer;
        } catch (error) {
          if (format >= SerializedFileFormatVersion.TypeTreeWithHeader && error instanceof CorruptError) {
            error.message = `type tree blob at offset ${blobOffset}: ${error.message}`;
          }
          throw error;
        }
      }
    } else {
      type.nodes = readTypeTreeLegacy(reader, format);
    }
    if (format >= SerializedFileFormatVersion.StoresTypeDependencies) {
      if (isRefType) {
        type.className = reader.readStringToNull();
        type.namespace = reader.readStringToNull();
        type.assemblyName = reader.readStringToNull();
      } else {
        type.typeDependencies = readInt32Array(reader);
      }
    }
    return type;
  }
  function readTypeTreeLegacy(reader, format) {
    const nodes = [];
    const pending = [1];
    while (pending.length > 0) {
      const top = pending.length - 1;
      if (pending[top] === 0) {
        pending.pop();
        continue;
      }
      pending[top]--;
      const type = reader.readStringToNull();
      const name = reader.readStringToNull();
      const byteSize = reader.readInt32();
      if (format === SerializedFileFormatVersion.Unknown_2)
        reader.readInt32();
      const index = format !== SerializedFileFormatVersion.Unknown_3 ? reader.readInt32() : 0;
      const typeFlags = reader.readInt32();
      const version = reader.readInt32();
      const metaFlag = format !== SerializedFileFormatVersion.Unknown_3 ? reader.readInt32() : 0;
      nodes.push({
        type,
        name,
        byteSize,
        index,
        typeFlags,
        version,
        metaFlag,
        level: top,
        typeStrOffset: 0,
        nameStrOffset: 0,
        refTypeHash: 0n
      });
      pending.push(readCount(reader, `type tree node "${name}" child`));
    }
    return nodes;
  }
  function readTypeTreeBlob(reader, format) {
    if (format >= SerializedFileFormatVersion.TypeTreeWithHeader) {
      const magic = reader.readString(4);
      if (magic !== "mhtt") {
        throw new CorruptError(`magic ${JSON.stringify(magic)}, expected "mhtt"`);
      }
      const blobFormat = reader.readInt32();
      if (blobFormat !== format) {
        throw new CorruptError(`blob format ${blobFormat}, expected ${format}`);
      }
    }
    const nodeCount = readCount(reader, "type tree node");
    const stringBufferSize = readCount(reader, "type tree string buffer size");
    const nodes = [];
    for (let i2 = 0; i2 < nodeCount; i2++) {
      const version = reader.readUInt16();
      const level = reader.readUInt8();
      const typeFlags = reader.readUInt8();
      const typeStrOffset = reader.readUInt32();
      const nameStrOffset = reader.readUInt32();
      const byteSize = reader.readInt32();
      const index = reader.readInt32();
      const metaFlag = reader.readInt32();
      const refTypeHash = format >= SerializedFileFormatVersion.TypeTreeNodeWithTypeFlags ? reader.readUInt64() : 0n;
      nodes.push({
        type: "",
        name: "",
        byteSize,
        index,
        typeFlags,
        version,
        metaFlag,
        level,
        typeStrOffset,
        nameStrOffset,
        refTypeHash
      });
    }
    const stringBuffer = reader.readBytes(stringBufferSize);
    for (const node of nodes) {
      node.type = readBlobString(stringBuffer, node.typeStrOffset);
      node.name = readBlobString(stringBuffer, node.nameStrOffset);
    }
    return { nodes, stringBuffer };
  }
  function readBlobString(buffer, value) {
    if ((value & COMMON_STRING_FLAG) !== 0)
      return commonString(value & 2147483647);
    if (value > buffer.length) {
      throw new CorruptError(`type tree string offset ${value} is past the end of the ${buffer.length}-byte buffer`);
    }
    const reader = new BinaryReader(buffer, "little");
    reader.position = value;
    return reader.readStringToNull();
  }
  function readInt32Array(reader) {
    const count2 = readCount(reader, "type dependency");
    if (count2 * 4 > reader.remaining) {
      throw new CorruptError(`${count2} type dependencies at offset ${reader.position} need ${count2 * 4} bytes, ${reader.remaining} remain`);
    }
    const values = [];
    for (let i2 = 0; i2 < count2; i2++)
      values.push(reader.readInt32());
    return values;
  }
  function readCount(reader, what) {
    const offset = reader.position;
    const value = reader.readInt32();
    if (value < 0)
      throw new CorruptError(`${what} count ${value} at offset ${offset} is negative`);
    if (value > reader.remaining) {
      throw new CorruptError(`${what} count ${value} at offset ${offset} exceeds the ${reader.remaining} bytes left`);
    }
    return value;
  }
  function readStringField(reader, owner, field) {
    const length = readCount(reader, `${owner} ${reader.pathId} ${field} byte`);
    const text = reader.readString(length);
    reader.align();
    return text;
  }
  function readNamedObject(reader) {
    const base = readEditorExtension(reader);
    const owner = classIdName(reader.type) ?? `class ${reader.type}`;
    return { ...base, m_Name: readStringField(reader, owner, "m_Name") };
  }
  var GUID_SIZE = 16;
  var DEFAULT_UNITY_VERSION = "2.5.0f5";
  var STRIPPED_VERSION$1 = "0.0.0";
  function readSerializedFile(data) {
    const reader = new BinaryReader(data, "big");
    const header = {
      metadataSize: reader.readUInt32(),
      fileSize: reader.readUInt32(),
      version: reader.readUInt32(),
      dataOffset: reader.readUInt32(),
      endianess: 0,
      reserved: new Uint8Array(0)
    };
    const format = header.version;
    if (format <= SerializedFileFormatVersion.Unsupported || format > SerializedFileFormatVersion.TypeTreeWithHeader) {
      throw new UnsupportedError("SerializedFile format version", format, "expected 2 to 23");
    }
    if (format >= SerializedFileFormatVersion.Unknown_9) {
      header.endianess = reader.readUInt8();
      header.reserved = reader.readBytes(3);
    } else {
      if (header.metadataSize > header.fileSize || header.fileSize > data.length) {
        throw new CorruptError(`metadata of ${header.metadataSize} bytes does not end a file of ${header.fileSize} bytes (${data.length} given)`);
      }
      reader.position = header.fileSize - header.metadataSize;
      header.endianess = reader.readUInt8();
    }
    if (format >= SerializedFileFormatVersion.LargeFilesSupport) {
      header.metadataSize = reader.readUInt32();
      header.fileSize = toOffset(reader.readInt64(), "file size");
      header.dataOffset = toOffset(reader.readInt64(), "data offset");
      reader.readInt64();
    }
    if (format >= SerializedFileFormatVersion.Unknown_9 && reader.position + header.metadataSize > data.length) {
      throw new CorruptError(`metadata of ${header.metadataSize} bytes at offset ${reader.position} runs past the end of ${data.length} bytes`);
    }
    if (header.endianess === 0)
      reader.endian = "little";
    let unityVersion = DEFAULT_UNITY_VERSION;
    let version = [0, 0, 0, 0];
    let buildType = "";
    if (format >= SerializedFileFormatVersion.Unknown_7) {
      unityVersion = reader.readStringToNull();
      ({ version, buildType } = parseUnityVersion(unityVersion));
    }
    const targetPlatform = format >= SerializedFileFormatVersion.Unknown_8 ? toBuildTarget(reader.readInt32()) : BuildTarget.UnknownPlatform;
    const enableTypeTree = format >= SerializedFileFormatVersion.HasTypeTreeHashes ? reader.readUInt8() !== 0 : true;
    const typeCount = readCount(reader, "type");
    const types = [];
    for (let i2 = 0; i2 < typeCount; i2++) {
      types.push(readSerializedType(reader, format, enableTypeTree, false));
    }
    let bigIdEnabled = 0;
    if (format >= SerializedFileFormatVersion.Unknown_7 && format < SerializedFileFormatVersion.Unknown_14)
      bigIdEnabled = reader.readInt32();
    const objectCount = readCount(reader, "object");
    const objects = [];
    for (let i2 = 0; i2 < objectCount; i2++) {
      objects.push(readObjectInfo(reader, format, bigIdEnabled, header.dataOffset, types));
    }
    const scriptTypes = [];
    if (format >= SerializedFileFormatVersion.HasScriptTypeIndex) {
      const scriptCount = readCount(reader, "script type");
      for (let i2 = 0; i2 < scriptCount; i2++) {
        const localSerializedFileIndex = reader.readInt32();
        let localIdentifierInFile;
        if (format < SerializedFileFormatVersion.Unknown_14) {
          localIdentifierInFile = BigInt(reader.readInt32());
        } else {
          reader.align(4);
          localIdentifierInFile = reader.readInt64();
        }
        scriptTypes.push({ localSerializedFileIndex, localIdentifierInFile });
      }
    }
    const externalCount = readCount(reader, "external");
    const externals = [];
    for (let i2 = 0; i2 < externalCount; i2++) {
      if (format >= SerializedFileFormatVersion.Unknown_6)
        reader.readStringToNull();
      let guid = null;
      let type = null;
      if (format >= SerializedFileFormatVersion.Unknown_5) {
        guid = reader.readBytes(GUID_SIZE);
        type = reader.readInt32();
      }
      const pathName = reader.readStringToNull();
      externals.push({ guid, type, pathName, fileName: baseName(pathName) });
    }
    const refTypes = [];
    if (format >= SerializedFileFormatVersion.SupportsRefObject) {
      const refTypeCount = readCount(reader, "ref type");
      for (let i2 = 0; i2 < refTypeCount; i2++) {
        refTypes.push(readSerializedType(reader, format, enableTypeTree, true));
      }
    }
    const userInformation = format >= SerializedFileFormatVersion.Unknown_5 ? reader.readStringToNull() : "";
    return {
      header,
      unityVersion,
      version,
      buildType,
      targetPlatform,
      bigEndian: header.endianess !== 0,
      enableTypeTree,
      types,
      bigIdEnabled,
      objects,
      scriptTypes,
      externals,
      refTypes,
      userInformation
    };
  }
  function readObjectInfo(reader, format, bigIdEnabled, dataOffset, types) {
    let pathId;
    if (bigIdEnabled !== 0) {
      pathId = reader.readInt64();
    } else if (format < SerializedFileFormatVersion.Unknown_14) {
      pathId = BigInt(reader.readInt32());
    } else {
      reader.align(4);
      pathId = reader.readInt64();
    }
    const relativeStart = format >= SerializedFileFormatVersion.LargeFilesSupport ? toOffset(reader.readInt64(), "object byteStart") : reader.readUInt32();
    const byteStart = relativeStart + dataOffset;
    if (!Number.isSafeInteger(byteStart)) {
      throw new CorruptError(`object ${pathId} byteStart ${byteStart} is not below 2^53`);
    }
    const byteSize = reader.readUInt32();
    const typeId = reader.readInt32();
    let classId;
    let serializedType;
    if (format < SerializedFileFormatVersion.RefactoredClassId) {
      classId = reader.readUInt16();
      serializedType = types.find((t) => t.classId === typeId) ?? null;
    } else {
      const type = types[typeId];
      if (!type) {
        throw new CorruptError(`object ${pathId} has type index ${typeId}, but the file has ${types.length} types`);
      }
      serializedType = type;
      classId = type.classId;
    }
    let isDestroyed = 0;
    if (format < SerializedFileFormatVersion.HasScriptTypeIndex)
      isDestroyed = reader.readUInt16();
    if (format >= SerializedFileFormatVersion.HasScriptTypeIndex && format < SerializedFileFormatVersion.RefactorTypeData) {
      const scriptTypeIndex = reader.readInt16();
      if (serializedType)
        serializedType.scriptTypeIndex = scriptTypeIndex;
    }
    let stripped = 0;
    if (format === SerializedFileFormatVersion.SupportsStrippedObject || format === SerializedFileFormatVersion.RefactoredClassId) {
      stripped = reader.readUInt8();
    }
    return { pathId, byteStart, byteSize, typeId, classId, serializedType, isDestroyed, stripped };
  }
  function setUnityVersion(file, text) {
    if (text === STRIPPED_VERSION$1)
      return;
    file.unityVersion = text;
    ({ version: file.version, buildType: file.buildType } = parseUnityVersion(text));
  }
  function parseUnityVersion(text) {
    const match = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:([A-Za-z]+)(\d+)?)?/.exec(text);
    const part = (i2) => Number(match?.[i2] ?? 0);
    return {
      version: [part(1), part(2), part(3), part(5)],
      buildType: match?.[4] ?? ""
    };
  }
  function baseName(path) {
    return path.slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1);
  }
  function toOffset(value, what) {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new CorruptError(`${what} ${value} is not a byte offset below 2^53`);
    }
    return Number(value);
  }
  function readVideoClip(reader) {
    const layout = videoClipLayout(reader);
    const base = readNamedObject(reader);
    if (!reader.version.every((part) => part === 0))
      return readFields$4(reader, layout, base);
    try {
      return readFields$4(reader, layout, base);
    } catch (error) {
      if (!(error instanceof CorruptError))
        throw error;
      const which = layout.videoShaders ? "2020.1" : "2019.2";
      throw refuse$5(reader, `the object does not fit ${which}'s VideoClip layout, the only one format ${reader.format} allows (${error.message})`);
    }
  }
  function readFields$4(reader, layout, base) {
    const out = { ...base };
    out.m_OriginalPath = readStringField(reader, "VideoClip", "m_OriginalPath");
    out.m_ProxyWidth = reader.readUInt32();
    out.m_ProxyHeight = reader.readUInt32();
    out.Width = reader.readUInt32();
    out.Height = reader.readUInt32();
    if (layout.aspectRatio) {
      out.m_PixelAspecRatioNum = reader.readUInt32();
      out.m_PixelAspecRatioDen = reader.readUInt32();
    }
    out.m_FrameRate = reader.readFloat64();
    out.m_FrameCount = reader.readUInt64();
    out.m_Format = reader.readInt32();
    out.m_AudioChannelCount = readArray$5(reader, "m_AudioChannelCount", (r) => r.readUInt16());
    reader.align();
    out.m_AudioSampleRate = readArray$5(reader, "m_AudioSampleRate", (r) => r.readUInt32());
    out.m_AudioLanguage = readArray$5(reader, "m_AudioLanguage", (r) => readStringField(r, "VideoClip", "m_AudioLanguage entry"));
    if (layout.videoShaders)
      out.m_VideoShaders = readArray$5(reader, "m_VideoShaders", readPPtr);
    out.m_ExternalResources = readStreamedResource(reader, "VideoClip", "m_ExternalResources");
    out.m_HasSplitAlpha = reader.readUInt8() !== 0;
    if (layout.sRGB)
      out.m_sRGB = reader.readUInt8() !== 0;
    if (reader.remaining !== 0) {
      throw new CorruptError(`VideoClip ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function videoClipLayout(reader) {
    const { version } = reader;
    if (version.every((part) => part === 0)) {
      if (reader.format >= SerializedFileFormatVersion.LargeFilesSupport) {
        return { aspectRatio: true, sRGB: true, videoShaders: true };
      }
      if (reader.format === SerializedFileFormatVersion.StoresTypeDependencies) {
        return { aspectRatio: true, sRGB: true, videoShaders: false };
      }
      throw refuse$5(reader, "below format 21 the format does not decide a VideoClip's layout");
    }
    if (!atLeast(version, 5, 6))
      throw refuse$5(reader, "no VideoClip before Unity 5.6");
    return {
      aspectRatio: atLeast(version, 2017, 2),
      sRGB: atLeast(version, 2019, 2),
      videoShaders: atLeast(version, 2020, 1)
    };
  }
  function readVideoClipData(reader, resources) {
    const clip = readVideoClip(reader);
    const videoData = readStreamedData(reader, resources, clip.m_ExternalResources, "VideoClip");
    return { ...clip, videoData };
  }
  function readStreamedResource(reader, owner, field) {
    const m_Source = readStringField(reader, owner, `${field}.m_Source`);
    const m_Offset = toNumber$1(reader, reader.readUInt64(), owner, `${field}.m_Offset`);
    const m_Size = toNumber$1(reader, reader.readUInt64(), owner, `${field}.m_Size`);
    return { m_Source, m_Offset, m_Size };
  }
  function readStreamedData(reader, resources, { m_Source, m_Offset, m_Size }, owner) {
    if (!m_Source) {
      throw new CorruptError(`${owner} ${reader.pathId} has no data: its resource path is empty (${m_Size} bytes at offset ${m_Offset} of no file)`);
    }
    const ref = { path: m_Source, offset: m_Offset, size: m_Size };
    if (!resources)
      throw new ResourceNotFoundError(m_Source, baseName(m_Source));
    return resources(ref, reader);
  }
  function toNumber$1(reader, value, owner, field) {
    if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new CorruptError(`${owner} ${reader.pathId} ${field} ${value} is not a byte offset below 2^53`);
    }
    return Number(value);
  }
  function readArray$5(reader, what, element) {
    const count2 = readCount(reader, `VideoClip ${reader.pathId} ${what}`);
    const out = [];
    for (let i2 = 0; i2 < count2; i2++)
      out.push(element(reader));
    return out;
  }
  function refuse$5(reader, why) {
    const hint = `object ${reader.pathId}: ${why}`;
    return new UnsupportedError("Unity version", reader.unityVersion, hint);
  }
  function readAudioClip(reader) {
    const { version } = reader;
    const stripped = version.every((part) => part === 0);
    if (stripped && reader.format < SerializedFileFormatVersion.RefactorShareableTypeTreeData) {
      throw refuse$4(reader, "below format 18 an AudioClip's layout depends on the Unity version");
    }
    if (!stripped && !atLeast(version, 3, 4)) {
      throw refuse$4(reader, "no known AudioClip layout before Unity 3.4");
    }
    if (reader.platform === BuildTarget.NoTarget) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's AudioClip holds editor-only fields`);
    }
    const base = readNamedObject(reader);
    if (!stripped) {
      const out = atLeast(version, 5, 0) ? readFields$3(reader, base, atLeast(version, 2017, 1)) : readLegacyFields(reader, base);
      checkEnd$1(reader);
      return out;
    }
    try {
      const out = readFields$3(reader, base, true);
      checkEnd$1(reader);
      return out;
    } catch (error) {
      if (!(error instanceof CorruptError))
        throw error;
      throw refuse$4(reader, `the object does not fit 2017.1's AudioClip layout, the only one formats 18 and later allow (${error.message})`);
    }
  }
  function checkEnd$1(reader) {
    if (reader.remaining !== 0) {
      throw new CorruptError(`AudioClip ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
  }
  function readFields$3(reader, base, ambisonic) {
    const out = { ...base };
    out.m_LoadType = reader.readInt32();
    out.m_Channels = reader.readInt32();
    out.m_Frequency = reader.readInt32();
    out.m_BitsPerSample = reader.readInt32();
    out.m_Length = reader.readFloat32();
    out.m_IsTrackerFormat = readBool$5(reader);
    if (ambisonic)
      out.m_Ambisonic = readBool$5(reader);
    reader.align();
    out.m_SubsoundIndex = reader.readInt32();
    out.m_PreloadAudioData = readBool$5(reader);
    out.m_LoadInBackground = readBool$5(reader);
    out.m_Legacy3D = readBool$5(reader);
    reader.align();
    out.m_Resource = readStreamedResource(reader, "AudioClip", "m_Resource");
    out.m_CompressionFormat = reader.readInt32();
    return out;
  }
  function readLegacyFields(reader, base) {
    const out = { ...base };
    out.m_Format = reader.readInt32();
    out.m_Type = reader.readInt32();
    out.m_3D = readBool$5(reader);
    out.m_UseHardware = readBool$5(reader);
    reader.align();
    out.m_Stream = reader.readInt32();
    const at = reader.position;
    const count2 = reader.readInt32();
    const padded = count2 + (4 - count2 % 4) % 4;
    if (count2 >= 0 && reader.remaining !== padded && reader.remaining === 4) {
      out.m_Size = count2;
      out.m_Offset = reader.readUInt32();
      return out;
    }
    if (count2 < 0 || count2 > reader.remaining) {
      throw new CorruptError(`AudioClip ${reader.pathId} m_AudioData byte count ${count2} at offset ${at} does not fit the ${reader.remaining} bytes left`);
    }
    out.m_AudioData = reader.readBytes(count2);
    reader.align();
    return out;
  }
  function readAudioClipData(reader, resources) {
    const clip = readAudioClip(reader);
    if (clip.m_AudioData) {
      if (clip.m_AudioData.length === 0) {
        throw new CorruptError(`AudioClip ${reader.pathId} has no data: m_AudioData is empty`);
      }
      return { ...clip, audioData: clip.m_AudioData };
    }
    if (clip.m_Offset !== void 0) {
      const source = `${reader.fileName}.resS`;
      const resource2 = { m_Source: source, m_Offset: clip.m_Offset, m_Size: clip.m_Size };
      return { ...clip, audioData: readStreamedData(reader, resources, resource2, "AudioClip") };
    }
    const resource = clip.m_Resource;
    return { ...clip, audioData: readStreamedData(reader, resources, resource, "AudioClip") };
  }
  function readBool$5(reader) {
    return reader.readUInt8() !== 0;
  }
  function refuse$4(reader, why) {
    const hint = `object ${reader.pathId}: ${why}`;
    return new UnsupportedError("Unity version", reader.unityVersion, hint);
  }
  var SpritePackingRotation = {
    None: 0,
    FlipHorizontal: 1,
    FlipVertical: 2,
    Rotate180: 3,
    Rotate90: 4
  };
  function readSprite(reader) {
    const version = layoutVersion$2(reader, "Sprite", 4, 3);
    const out = readNamedObject(reader);
    assumingLayout(reader, "Sprite", () => readSpriteFields(reader, version, out));
    return out;
  }
  function readSpriteFields(reader, version, out) {
    out.m_Rect = readRectf$1(reader);
    out.m_Offset = readVector2$3(reader);
    if (atLeast(version, 4, 5))
      out.m_Border = readVector4(reader);
    out.m_PixelsToUnits = reader.readFloat32();
    if (atLeast(version, 5, 4, 2) || isPatchFrom(reader, 5, 4, 1, 3)) {
      out.m_Pivot = readVector2$3(reader);
    }
    out.m_Extrude = reader.readUInt32();
    if (atLeast(version, 5, 3) && !atLeast(version, 6e3, 5)) {
      out.m_IsPolygon = readBool$4(reader);
    }
    reader.align();
    if (atLeast(version, 2017, 1)) {
      out.m_RenderDataKey = [readGUID(reader), reader.readInt64()];
      out.m_AtlasTags = readArray$4(reader, "Sprite", "m_AtlasTags", (r) => readStringField(r, "Sprite", "m_AtlasTags tag"));
      out.m_SpriteAtlas = readPPtr(reader);
    }
    out.m_RD = readSpriteRenderData(reader, version);
    reader.align();
    if (atLeast(version, 2017, 1)) {
      out.m_PhysicsShape = readArray$4(reader, "Sprite", "m_PhysicsShape", (r) => readArray$4(r, "Sprite", "m_PhysicsShape outline", readVector2$3));
    }
    if (atLeast(version, 2018, 1)) {
      out.m_Bones = readArray$4(reader, "Sprite", "m_Bones", (r) => readBone(r, version, "Sprite", "m_Bones"));
    }
    if (atLeast(version, 2023, 1)) {
      out.m_ScriptableObjects = readArray$4(reader, "Sprite", "m_ScriptableObjects", readPPtr);
    }
    endOfObject(reader, "Sprite");
  }
  function readSpriteRenderData(reader, version) {
    const out = { texture: readPPtr(reader) };
    if (atLeast(version, 5, 2))
      out.alphaTexture = readPPtr(reader);
    if (atLeast(version, 2019, 1))
      out.secondaryTextures = readSecondaryTextures(reader, "Sprite");
    if (atLeast(version, 5, 6)) {
      out.m_SubMeshes = readArray$4(reader, "Sprite", "m_SubMeshes", (r) => readSubMesh(r, version));
      const indexBytes = readCount(reader, `Sprite ${reader.pathId} m_IndexBuffer byte`);
      out.m_IndexBuffer = reader.readBytes(indexBytes);
      reader.align();
      out.m_VertexData = readVertexData(reader, version, "Sprite");
    } else {
      out.vertices = readArray$4(reader, "Sprite", "vertices", (r) => readSpriteVertex(r, version));
      out.indices = readArray$4(reader, "Sprite", "indices", (r) => r.readUInt16());
      reader.align();
    }
    if (atLeast(version, 2018, 1)) {
      out.m_Bindpose = readArray$4(reader, "Sprite", "m_Bindpose", readMatrix$1);
      if (!atLeast(version, 2018, 2)) {
        out.m_SourceSkin = readArray$4(reader, "Sprite", "m_SourceSkin", readBoneWeights);
      }
    }
    if (atLeast(version, 6e3, 5))
      out.m_BlendShapes = readBlendShapeData(reader, version, "Sprite");
    out.textureRect = readRectf$1(reader);
    out.textureRectOffset = readVector2$3(reader);
    const [major, minor, patch] = version;
    if (atLeast(version, 5, 6) || major === 5 && minor === 5 && patch >= 3 || major === 5 && minor === 4 && patch >= 6) {
      out.atlasRectOffset = readVector2$3(reader);
    }
    out.settingsRaw = reader.readUInt32();
    if (atLeast(version, 4, 5))
      out.uvTransform = readVector4(reader);
    if (atLeast(version, 2017, 1))
      out.downscaleMultiplier = reader.readFloat32();
    return out;
  }
  function readSpriteVertex(reader, version) {
    const pos = reader.readVector3();
    return atLeast(version, 4, 5) ? { pos } : { pos, uv: readVector2$3(reader) };
  }
  function readSubMesh(reader, version) {
    const out = {
      firstByte: reader.readUInt32(),
      indexCount: reader.readUInt32(),
      topology: reader.readInt32()
    };
    if (atLeast(version, 2017, 3))
      out.baseVertex = reader.readUInt32();
    out.firstVertex = reader.readUInt32();
    out.vertexCount = reader.readUInt32();
    out.localAABB = { m_Center: vector3(reader, version), m_Extent: vector3(reader, version) };
    return out;
  }
  function readVertexData(reader, version, owner) {
    const out = {};
    if (!atLeast(version, 2018, 1))
      out.m_CurrentChannels = reader.readInt32();
    out.m_VertexCount = reader.readUInt32();
    out.m_Channels = readArray$4(reader, owner, "m_Channels", (r) => ({
      stream: r.readUInt8(),
      offset: r.readUInt8(),
      format: r.readUInt8(),
      dimension: r.readUInt8()
    }));
    out.m_DataSize = reader.readBytes(readCount(reader, `${owner} ${reader.pathId} m_DataSize byte`));
    reader.align();
    return out;
  }
  function readMatrix$1(reader) {
    const out = {};
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 4; column++) {
        out[`e${row}${column}`] = reader.readFloat32();
      }
    }
    return out;
  }
  function readBoneWeights(reader) {
    return {
      "weight[0]": reader.readFloat32(),
      "weight[1]": reader.readFloat32(),
      "weight[2]": reader.readFloat32(),
      "weight[3]": reader.readFloat32(),
      "boneIndex[0]": reader.readInt32(),
      "boneIndex[1]": reader.readInt32(),
      "boneIndex[2]": reader.readInt32(),
      "boneIndex[3]": reader.readInt32()
    };
  }
  function readBlendShapeData(reader, version, owner, field = "m_BlendShapes") {
    const out = {
      vertices: readArray$4(reader, owner, `${field} vertices`, (r) => ({
        vertex: vector3(r, version),
        normal: vector3(r, version),
        tangent: vector3(r, version),
        index: r.readUInt32()
      })),
      shapes: readArray$4(reader, owner, `${field} shapes`, (r) => {
        const shape = {
          firstVertex: r.readUInt32(),
          vertexCount: r.readUInt32(),
          hasNormals: readBool$4(r),
          hasTangents: readBool$4(r)
        };
        r.align();
        return shape;
      }),
      channels: readArray$4(reader, owner, `${field} channels`, (r) => ({
        name: readStringField(r, owner, `${field} channel name`),
        nameHash: r.readUInt32(),
        frameIndex: r.readInt32(),
        frameCount: r.readInt32()
      })),
      fullWeights: readArray$4(reader, owner, `${field} fullWeights`, (r) => r.readFloat32())
    };
    reader.align();
    return out;
  }
  function readBone(reader, version, owner, field) {
    const v2021 = atLeast(version, 2021, 1);
    const out = { name: readStringField(reader, owner, `${field} name`) };
    if (v2021)
      out.guid = readStringField(reader, owner, `${field} guid`);
    out.position = vector3(reader, version);
    out.rotation = {
      x: reader.readFloat32(),
      y: reader.readFloat32(),
      z: reader.readFloat32(),
      w: reader.readFloat32()
    };
    out.length = reader.readFloat32();
    out.parentId = reader.readInt32();
    if (v2021)
      out.color = { rgba: reader.readUInt32() };
    return out;
  }
  function readSecondaryTextures(reader, owner) {
    return readArray$4(reader, owner, "secondaryTextures", (r) => ({
      texture: readPPtr(r),
      // Upstream reads a C string here; Unity writes an aligned string.
      name: readStringField(r, owner, "secondaryTextures name")
    }));
  }
  function readRectf$1(reader) {
    return {
      x: reader.readFloat32(),
      y: reader.readFloat32(),
      width: reader.readFloat32(),
      height: reader.readFloat32()
    };
  }
  function readVector2$3(reader) {
    return { x: reader.readFloat32(), y: reader.readFloat32() };
  }
  function readVector4(reader) {
    return {
      x: reader.readFloat32(),
      y: reader.readFloat32(),
      z: reader.readFloat32(),
      w: reader.readFloat32()
    };
  }
  function readGUID(reader) {
    const out = {};
    for (let i2 = 0; i2 < 4; i2++)
      out[`data[${i2}]`] = reader.readUInt32();
    return out;
  }
  function readArray$4(reader, owner, what, element) {
    const count2 = readCount(reader, `${owner} ${reader.pathId} ${what}`);
    const out = [];
    for (let i2 = 0; i2 < count2; i2++)
      out.push(element(reader));
    return out;
  }
  function isPatchFrom(reader, major, minor, patch, build) {
    const [a, b, c, d] = reader.version;
    return a === major && b === minor && c === patch && reader.buildType === "p" && d >= build;
  }
  var UNITY_2019$1 = [2019, 4, 0, 0];
  function layoutVersion$2(reader, owner, major, minor) {
    let { version } = reader;
    const { format } = reader;
    if (version.every((part) => part === 0)) {
      if (format < SerializedFileFormatVersion.RefactorShareableTypeTreeData || format > SerializedFileFormatVersion.StoresTypeDependencies) {
        throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: a ${owner}'s layout depends on the Unity version, which this format ${format} file does not record, and its bytes cannot decide it`);
      }
      version = UNITY_2019$1;
    } else if (!atLeast(version, major, minor)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: Unity has no ${owner} before ${major}.${minor}`);
    }
    if (reader.platform === BuildTarget.NoTarget) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's ${owner} holds editor-only fields`);
    }
    return version;
  }
  function assumingLayout(reader, owner, read) {
    if (!reader.version.every((part) => part === 0)) {
      read();
      return;
    }
    try {
      read();
    } catch (error) {
      if (!(error instanceof CorruptError))
        throw error;
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: the object does not fit 2019's ${owner} layout, the only one formats 18 to 21 allow (${error.message})`);
    }
  }
  function vector3(reader, version) {
    if (version === reader.version)
      return reader.readVector3();
    return { x: reader.readFloat32(), y: reader.readFloat32(), z: reader.readFloat32() };
  }
  function endOfObject(reader, owner) {
    if (reader.remaining !== 0) {
      throw new CorruptError(`${owner} ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
  }
  function readBool$4(reader) {
    return reader.readUInt8() !== 0;
  }
  function readTexture$1(reader) {
    const { version } = reader;
    if (version.every((part) => part === 0)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: a texture's fields depend on the Unity version, and this file does not record one`);
    }
    if (reader.platform === BuildTarget.NoTarget) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's texture holds editor-only fields`);
    }
    const base = readNamedObject(reader);
    if (!atLeast(version, 2017, 3))
      return base;
    const out = { ...base };
    if (!atLeast(version, 2023, 2)) {
      out.m_ForcedFallbackFormat = reader.readInt32();
      out.m_DownscaleFallback = reader.readUInt8() !== 0;
    }
    if (atLeast(version, 2020, 2))
      out.m_IsAlphaChannelOptional = reader.readUInt8() !== 0;
    reader.align();
    return out;
  }
  function readTexture2D(reader) {
    const out = readTexture2DFields(reader, "Texture2D");
    if (reader.remaining !== 0) {
      throw new CorruptError(`Texture2D ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function readTexture2DFields(reader, owner) {
    const base = readTexture$1(reader);
    const { version } = reader;
    const v2020_1 = atLeast(version, 2020, 1);
    const out = { ...base };
    out.m_Width = reader.readInt32();
    out.m_Height = reader.readInt32();
    out.m_CompleteImageSize = v2020_1 ? reader.readUInt32() : reader.readInt32();
    if (v2020_1)
      out.m_MipsStripped = reader.readInt32();
    out.m_TextureFormat = reader.readInt32();
    if (atLeast(version, 5, 2))
      out.m_MipCount = reader.readInt32();
    else
      out.m_MipMap = readBool$3(reader);
    if (atLeast(version, 2, 6))
      out.m_IsReadable = readBool$3(reader);
    if (v2020_1) {
      out.m_IsPreProcessed = readBool$3(reader);
      readMipmapLimit(reader, out, owner);
    } else if (atLeast(version, 2019, 4, 9)) {
      readMipmapLimit(reader, out, owner);
      out.m_IsPreProcessed = readBool$3(reader);
    } else {
      readMipmapLimit(reader, out, owner);
    }
    if (atLeast(version, 3, 0) && !atLeast(version, 5, 5))
      out.m_ReadAllowed = readBool$3(reader);
    if (atLeast(version, 2018, 2))
      out.m_StreamingMipmaps = readBool$3(reader);
    reader.align();
    if (atLeast(version, 2018, 2))
      out.m_StreamingMipmapsPriority = reader.readInt32();
    out.m_ImageCount = reader.readInt32();
    out.m_TextureDimension = reader.readInt32();
    out.m_TextureSettings = readTextureSettings(reader);
    if (atLeast(version, 3, 0))
      out.m_LightmapFormat = reader.readInt32();
    if (atLeast(version, 3, 5))
      out.m_ColorSpace = reader.readInt32();
    if (atLeast(version, 2020, 2)) {
      out.m_PlatformBlob = reader.readBytes(readCount(reader, "m_PlatformBlob byte"));
      reader.align();
    }
    out["image data"] = reader.readBytes(readCount(reader, "image data byte"));
    reader.align();
    if (atLeast(version, 5, 3))
      out.m_StreamData = readStreamingInfo(reader, owner);
    return out;
  }
  function readMipmapLimit(reader, out, owner) {
    if (atLeast(reader.version, 2022, 2)) {
      out.m_IgnoreMipmapLimit = readBool$3(reader);
      reader.align();
      out.m_MipmapLimitGroupName = readStringField(reader, owner, "m_MipmapLimitGroupName");
    } else if (atLeast(reader.version, 2019, 3)) {
      out.m_IgnoreMasterTextureLimit = readBool$3(reader);
    }
  }
  function readTextureSettings(reader) {
    const m_FilterMode = reader.readInt32();
    const m_Aniso = reader.readInt32();
    const m_MipBias = reader.readFloat32();
    if (atLeast(reader.version, 2017, 1)) {
      return {
        m_FilterMode,
        m_Aniso,
        m_MipBias,
        m_WrapU: reader.readInt32(),
        m_WrapV: reader.readInt32(),
        m_WrapW: reader.readInt32()
      };
    }
    return { m_FilterMode, m_Aniso, m_MipBias, m_WrapMode: reader.readInt32() };
  }
  function readStreamingInfo(reader, owner = "Texture2D", version = reader.version) {
    let offset;
    if (atLeast(version, 2020, 1)) {
      const value = reader.readUInt64();
      if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
        throw new CorruptError(`${owner} ${reader.pathId} m_StreamData offset ${value} is not a byte offset below 2^53`);
      }
      offset = Number(value);
    } else {
      offset = reader.readUInt32();
    }
    const size = reader.readUInt32();
    return { offset, size, path: readStringField(reader, owner, "m_StreamData path") };
  }
  function readBool$3(reader) {
    return reader.readUInt8() !== 0;
  }
  function readCubemap(reader) {
    refuseBefore2019(reader, "Cubemap");
    const out = readTexture2DFields(reader, "Cubemap");
    out.m_SourceTextures = readArray$4(reader, "Cubemap", "m_SourceTextures", readPPtr);
    if (reader.remaining !== 0) {
      throw new CorruptError(`Cubemap ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function refuseBefore2019(reader, owner) {
    const stripped = reader.version.every((part) => part === 0);
    if (!stripped && !atLeast(reader.version, 2019, 1)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: the ${owner} reader reads Unity 2019.1 and later, the supported floor; readTypeTree() reads an older one`);
    }
  }
  var GfxPrimitiveType = {
    Triangles: 0,
    TriangleStrip: 1,
    Quads: 2,
    Lines: 3,
    LineStrip: 4,
    Points: 5
  };
  function readMesh(reader) {
    const stripped = reader.version.every((part) => part === 0);
    if (!stripped && !atLeast(reader.version, 2019, 1)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: the Mesh reader reads Unity 2019.1 and later, the supported floor; readTypeTree() reads an older one`);
    }
    const version = layoutVersion$2(reader, "Mesh", 2019, 1);
    const out = readNamedObject(reader);
    assumingLayout(reader, "Mesh", () => readMeshFields(reader, version, out));
    return out;
  }
  function readMeshFields(reader, version, out) {
    out.m_SubMeshes = readArray$4(reader, "Mesh", "m_SubMeshes", (r) => readSubMesh(r, version));
    out.m_Shapes = readBlendShapeData(reader, version, "Mesh", "m_Shapes");
    out.m_BindPose = readArray$4(reader, "Mesh", "m_BindPose", readMatrix$1);
    out.m_BoneNameHashes = readArray$4(reader, "Mesh", "m_BoneNameHashes", (r) => r.readUInt32());
    out.m_RootBoneNameHash = reader.readUInt32();
    out.m_BonesAABB = readArray$4(reader, "Mesh", "m_BonesAABB", (r) => ({
      m_Min: readVector3f(r),
      m_Max: readVector3f(r)
    }));
    out.m_VariableBoneCountWeights = {
      m_Data: readArray$4(reader, "Mesh", "m_VariableBoneCountWeights", (r) => r.readUInt32())
    };
    out.m_MeshCompression = reader.readUInt8();
    out.m_IsReadable = readBool$2(reader);
    out.m_KeepVertices = readBool$2(reader);
    out.m_KeepIndices = readBool$2(reader);
    reader.align();
    out.m_IndexFormat = reader.readInt32();
    out.m_IndexBuffer = readByteArray$1(reader, "m_IndexBuffer");
    out.m_VertexData = readVertexData(reader, version, "Mesh");
    out.m_CompressedMesh = readCompressedMesh(reader);
    out.m_LocalAABB = { m_Center: readVector3f(reader), m_Extent: readVector3f(reader) };
    if (!atLeast(version, 6e3, 6))
      out.m_MeshUsageFlags = reader.readInt32();
    if (atLeast(version, 2022, 1))
      out.m_CookingOptions = reader.readInt32();
    if (atLeast(version, 6e3, 6)) {
      out.m_PreBakeConvexCollisionMesh = readBool$2(reader);
      out.m_PreBakeTriangleCollisionMesh = readBool$2(reader);
      reader.align();
    }
    out.m_BakedConvexCollisionMesh = readByteArray$1(reader, "m_BakedConvexCollisionMesh");
    out.m_BakedTriangleCollisionMesh = readByteArray$1(reader, "m_BakedTriangleCollisionMesh");
    out["m_MeshMetrics[0]"] = reader.readFloat32();
    out["m_MeshMetrics[1]"] = reader.readFloat32();
    reader.align();
    out.m_StreamData = readStreamingInfo(reader, "Mesh", version);
    if (atLeast(version, 6e3, 2))
      out.m_MeshLodInfo = readMeshLodInfo(reader);
    endOfObject(reader, "Mesh");
  }
  function readCompressedMesh(reader) {
    return {
      m_Vertices: readPackedFloats(reader, "m_Vertices"),
      m_UV: readPackedFloats(reader, "m_UV"),
      m_Normals: readPackedFloats(reader, "m_Normals"),
      m_Tangents: readPackedFloats(reader, "m_Tangents"),
      m_Weights: readPackedInts(reader, "m_Weights"),
      m_NormalSigns: readPackedInts(reader, "m_NormalSigns"),
      m_TangentSigns: readPackedInts(reader, "m_TangentSigns"),
      m_FloatColors: readPackedFloats(reader, "m_FloatColors"),
      m_BoneIndices: readPackedInts(reader, "m_BoneIndices"),
      m_Triangles: readPackedInts(reader, "m_Triangles"),
      m_UVInfo: reader.readUInt32()
    };
  }
  function readPackedFloats(reader, field) {
    const m_NumItems = reader.readUInt32();
    const m_Range = reader.readFloat32();
    const m_Start = reader.readFloat32();
    const m_Data = readByteArray$1(reader, `m_CompressedMesh.${field}.m_Data`);
    const m_BitSize = reader.readUInt8();
    reader.align();
    return { m_NumItems, m_Range, m_Start, m_Data, m_BitSize };
  }
  function readPackedInts(reader, field) {
    const m_NumItems = reader.readUInt32();
    const m_Data = readByteArray$1(reader, `m_CompressedMesh.${field}.m_Data`);
    const m_BitSize = reader.readUInt8();
    reader.align();
    return { m_NumItems, m_Data, m_BitSize };
  }
  function readMeshLodInfo(reader) {
    return {
      m_LodSelectionCurve: { m_LodSlope: reader.readFloat32(), m_LodBias: reader.readFloat32() },
      m_NumLevels: reader.readInt32(),
      m_SubMeshes: readArray$4(reader, "Mesh", "m_MeshLodInfo.m_SubMeshes", (r) => ({
        m_Levels: readArray$4(r, "Mesh", "m_MeshLodInfo.m_SubMeshes.m_Levels", (l) => ({
          m_IndexStart: l.readUInt32(),
          m_IndexCount: l.readUInt32()
        }))
      }))
    };
  }
  function readByteArray$1(reader, field) {
    const bytes = reader.readBytes(readCount(reader, `Mesh ${reader.pathId} ${field} byte`));
    reader.align();
    return bytes;
  }
  function readVector3f(reader) {
    return { x: reader.readFloat32(), y: reader.readFloat32(), z: reader.readFloat32() };
  }
  function readBool$2(reader) {
    return reader.readUInt8() !== 0;
  }
  function readMeshData(reader, resources) {
    const mesh = readMesh(reader);
    let vertexBytes = mesh.m_VertexData.m_DataSize;
    const stream = mesh.m_StreamData;
    if (stream.path && mesh.m_VertexData.m_VertexCount > 0) {
      if (!resources)
        throw new ResourceNotFoundError(stream.path, baseName(stream.path));
      vertexBytes = resources(stream, reader);
    }
    const decoded = new Decoder2(mesh, reader);
    decoded.readVertexStreams(vertexBytes);
    decoded.decompress();
    const indices = decoded.triangles();
    const { vertexCount, vertices, normals, tangents, colors, uv, skin } = decoded;
    return {
      ...mesh,
      vertexCount,
      ...vertices && { vertices },
      ...normals && { normals },
      ...tangents && { tangents },
      ...colors && { colors },
      uv,
      ...skin && { skin },
      indices
    };
  }
  var FORMAT_SIZE = [
    4,
    // Float
    2,
    // Float16
    1,
    // UNorm8
    1,
    // SNorm8
    2,
    // UNorm16
    2,
    // SNorm16
    1,
    // UInt8
    1,
    // SInt8
    2,
    // UInt16
    2,
    // SInt16
    4,
    // UInt32
    4
    // SInt32
  ];
  var FIRST_INT_FORMAT = 6;
  var EPSILON = Math.fround(1e-5);
  var f = Math.fround;
  var Decoder2 = class {
    constructor(mesh, reader) {
      this.mesh = mesh;
      this.reader = reader;
      this.uv = new Array(8).fill(void 0);
      this.vertexCount = mesh.m_VertexData.m_VertexCount;
      this.indexBuffer = this.readIndexBuffer();
    }
    /** `Mesh <pathId>`, for error messages. */
    get owner() {
      return `Mesh ${this.reader.pathId}`;
    }
    /** Upstream's `m_IndexBuffer`: `UInt16` or `UInt32` values in the file's byte order. */
    readIndexBuffer() {
      const bytes = this.mesh.m_IndexBuffer;
      const view2 = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const little = this.reader.endian === "little";
      const size = this.mesh.m_IndexFormat === 0 ? 2 : 4;
      const out = new Uint32Array(Math.floor(bytes.length / size));
      for (let i2 = 0; i2 < out.length; i2++) {
        out[i2] = size === 2 ? view2.getUint16(i2 * 2, little) : view2.getUint32(i2 * 4, little);
      }
      return out;
    }
    /** Upstream `VertexData.GetStreams`: each stream's channels, start and stride. */
    streams() {
      const { m_VertexCount: count2, m_Channels: channels } = this.mesh.m_VertexData;
      const streamCount = Math.max(-1, ...channels.map((c) => c.stream)) + 1;
      const out = [];
      let offset = 0;
      for (let s = 0; s < streamCount; s++) {
        let channelMask = 0;
        let stride = 0;
        channels.forEach((channel, chn) => {
          const dimension = channel.dimension & 15;
          if (channel.stream !== s || dimension === 0)
            return;
          channelMask |= 1 << chn;
          stride += dimension * this.formatSize(channel.format, chn);
        });
        out.push({ channelMask, offset, stride });
        offset = offset + Math.imul(count2, stride) >>> 0;
        offset = (offset + 15 & -16) >>> 0;
      }
      return out;
    }
    /** Bytes per component of a vertex format (upstream `MeshHelper.GetFormatSize`). */
    formatSize(format, chn) {
      const size = FORMAT_SIZE[format];
      if (size === void 0) {
        throw new UnsupportedError("vertex format", format, `${this.owner} channel ${chn}`);
      }
      return size;
    }
    /** Upstream `ReadVertexData`, for the 2018+ channel numbering. */
    readVertexStreams(bytes) {
      const streams = this.streams();
      const view2 = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const little = this.reader.endian === "little";
      const count2 = this.vertexCount;
      this.mesh.m_VertexData.m_Channels.forEach((channel, chn) => {
        const dimension = channel.dimension & 15;
        if (dimension === 0)
          return;
        const stream = streams[channel.stream];
        if ((stream.channelMask >>> chn & 1) === 0)
          return;
        const format = channel.format;
        const size = this.formatSize(format, chn);
        const start = stream.offset + channel.offset;
        const at = (v, d) => start + stream.stride * v + size * d;
        if (count2 > 0 && at(count2 - 1, dimension - 1) + size > bytes.length) {
          throw new CorruptError(`${this.owner} channel ${chn}: ${count2} vertices of stride ${stream.stride} from byte ${start} run past the ${bytes.length} bytes of vertex data`);
        }
        const isInt = format >= FIRST_INT_FORMAT;
        const length = count2 * dimension;
        const values = isInt ? new Int32Array(length) : new Float32Array(length);
        for (let v = 0; v < count2; v++) {
          for (let d = 0; d < dimension; d++) {
            values[v * dimension + d] = component(view2, at(v, d), format, little);
          }
        }
        this.assign(chn, dimension, format, isInt ? void 0 : values, values);
      });
    }
    /**
     * Upstream's switch on the channel (2018+ numbering): an attribute takes
     * the float components, so an integer format leaves it `undefined`.
     */
    assign(chn, dimension, format, floats, values) {
      if (chn === 0)
        this.vertices = floats;
      else if (chn === 1)
        this.normals = floats;
      else if (chn === 2)
        this.tangents = floats;
      else if (chn === 3)
        this.colors = floats;
      else if (chn >= 4 && chn <= 11)
        this.uv[chn - 4] = floats;
      else if (chn === 12 || chn === 13) {
        const weights = chn === 12;
        if (weights !== (floats !== void 0)) {
          throw new UnsupportedError("vertex format", format, `${this.owner}: bone ${weights ? "weights" : "indices"} in ${weights ? "an integer" : "a float"} format`);
        }
        if (dimension > 4) {
          throw new UnsupportedError("bones per vertex", dimension, `${this.owner}: a vertex holds at most four bone ${weights ? "weights" : "indices"}`);
        }
        const skin = this.skin ?? (this.skin = newSkin(this.vertexCount));
        for (let i2 = 0; i2 < this.vertexCount; i2++) {
          for (let j = 0; j < dimension; j++) {
            const value = values[i2 * dimension + j];
            if (weights)
              skin[i2].weight[j] = value;
            else
              skin[i2].boneIndex[j] = value;
          }
        }
      }
    }
    /**
     * Upstream `DecompressCompressedMesh`, from 5.0: each non-empty vector
     * replaces its attribute.
     */
    decompress() {
      const packed = this.mesh.m_CompressedMesh;
      if (packed.m_Vertices.m_NumItems > 0) {
        this.vertexCount = Math.trunc(packed.m_Vertices.m_NumItems / 3);
        this.vertices = this.unpackFloats(packed.m_Vertices, "m_Vertices", 3);
      }
      if (packed.m_UV.m_NumItems > 0)
        this.decompressUV(packed);
      if (packed.m_Normals.m_NumItems > 0) {
        const signs = this.unpackInts(packed.m_NormalSigns, "m_NormalSigns");
        this.normals = this.decompressDirections(packed.m_Normals, "m_Normals", signs, 1, 3);
      }
      if (packed.m_Tangents.m_NumItems > 0) {
        const signs = this.unpackInts(packed.m_TangentSigns, "m_TangentSigns");
        this.tangents = this.decompressDirections(packed.m_Tangents, "m_Tangents", signs, 2, 4);
      }
      if (packed.m_FloatColors.m_NumItems > 0) {
        this.colors = this.unpackFloats(packed.m_FloatColors, "m_FloatColors", 1);
      }
      if (packed.m_Weights.m_NumItems > 0)
        this.decompressSkin(packed);
      if (packed.m_Triangles.m_NumItems > 0) {
        this.indexBuffer = Uint32Array.from(this.unpackInts(packed.m_Triangles, "m_Triangles"));
      }
    }
    /** The UV channels of a compressed mesh, by `m_UVInfo`, or UV0 and UV1 without it. */
    decompressUV(packed) {
      const count2 = this.vertexCount;
      const info = packed.m_UVInfo;
      if (info === 0) {
        this.uv[0] = this.unpackFloats(packed.m_UV, "m_UV", 2, 0, count2);
        if (packed.m_UV.m_NumItems >= count2 * 4) {
          this.uv[1] = this.unpackFloats(packed.m_UV, "m_UV", 2, count2 * 2, count2);
        }
        return;
      }
      let start = 0;
      for (let uv = 0; uv < 8; uv++) {
        const bits2 = info >>> uv * 4 & 15;
        if ((bits2 & 4) === 0)
          continue;
        const dimension = 1 + (bits2 & 3);
        this.uv[uv] = this.unpackFloats(packed.m_UV, "m_UV", dimension, start, count2);
        start += dimension * count2;
      }
    }
    /**
     * Normals (`width` 3) or tangents (4) from their packed x and y: z from the
     * unit length, negated where its sign is 0, and a tangent's w from the
     * second sign. Every step in float32, as upstream's `float` arithmetic.
     */
    decompressDirections(vector, field, signs, signsPerItem, width) {
      const xy = this.unpackFloats(vector, field, 2);
      const count2 = Math.trunc(vector.m_NumItems / 2);
      if (signs.length < count2 * signsPerItem) {
        throw new CorruptError(`${this.owner} m_CompressedMesh.${field}: ${count2} items need ${count2 * signsPerItem} signs, and there are ${signs.length}`);
      }
      const out = new Float32Array(count2 * width);
      for (let i2 = 0; i2 < count2; i2++) {
        let x2 = xy[i2 * 2];
        let y = xy[i2 * 2 + 1];
        const zsqr = f(f(1 - f(x2 * x2)) - f(y * y));
        let z;
        if (zsqr >= 0) {
          z = f(Math.sqrt(zsqr));
        } else {
          z = 0;
          const length = f(Math.sqrt(f(f(f(x2 * x2) + f(y * y)) + f(z * z))));
          if (length > EPSILON) {
            const inverse = f(1 / length);
            x2 = f(x2 * inverse);
            y = f(y * inverse);
            z = f(z * inverse);
          } else {
            x2 = y = z = 0;
          }
        }
        if (signs[i2 * signsPerItem] === 0)
          z = -z;
        out[i2 * width] = x2;
        out[i2 * width + 1] = y;
        out[i2 * width + 2] = z;
        if (width === 4)
          out[i2 * width + 3] = signs[i2 * 2 + 1] > 0 ? 1 : -1;
      }
      return out;
    }
    /**
     * Bone weights in 31ths, up to four per vertex: a vertex ends when its
     * weights reach 31, or after three, whose remainder makes a fourth with
     * one more bone index.
     */
    decompressSkin(packed) {
      const weights = this.unpackInts(packed.m_Weights, "m_Weights");
      const bones = this.unpackInts(packed.m_BoneIndices, "m_BoneIndices");
      const skin = this.skin = newSkin(this.vertexCount);
      let vertex = 0;
      let bone = 0;
      let j = 0;
      let sum = 0;
      const next = () => {
        if (bone >= bones.length) {
          throw new CorruptError(`${this.owner} m_CompressedMesh: the bone weights need more than the ${bones.length} bone indices of m_BoneIndices`);
        }
        return bones[bone++];
      };
      for (const weight of weights) {
        const at = skin[vertex];
        if (!at) {
          throw new CorruptError(`${this.owner} m_CompressedMesh: m_Weights runs past the ${skin.length} vertices`);
        }
        at.weight[j] = f(weight / 31);
        at.boneIndex[j] = next();
        j++;
        sum += weight;
        if (sum >= 31) {
          for (; j < 4; j++) {
            at.weight[j] = 0;
            at.boneIndex[j] = 0;
          }
        } else if (j === 3) {
          at.weight[3] = f((31 - sum) / 31);
          at.boneIndex[3] = next();
        } else {
          continue;
        }
        vertex++;
        j = 0;
        sum = 0;
      }
    }
    /**
     * Upstream `PackedFloatVector.UnpackFloats`, for the strides it is called
     * with (`itemCount` floats a chunk): `chunks` chunks from item `start`,
     * every chunk of the vector by default. In float32, as upstream's `float`
     * arithmetic: `x / (scale * (2^bits - 1)) + m_Start`, `scale` being
     * `1 / m_Range`.
     */
    unpackFloats(vector, field, itemCount, start = 0, chunks = Math.trunc(vector.m_NumItems / itemCount)) {
      const bits2 = vector.m_BitSize;
      const total = itemCount * chunks;
      this.checkBits(vector, field, start, total);
      const scale = f(1 / vector.m_Range);
      const denominator = f(scale * f((1 << bits2) - 1 | 0));
      const mask = (1 << bits2 >>> 0) - 1;
      const out = new Float32Array(total);
      const read = bitReader(vector.m_Data, bits2 * start);
      for (let i2 = 0; i2 < total; i2++) {
        const x2 = (read(bits2) & mask) >>> 0;
        out[i2] = f(f(f(x2) / denominator) + vector.m_Start);
      }
      return out;
    }
    /** Upstream `PackedIntVector.UnpackInts`: every item, as Int32 values. */
    unpackInts(vector, field) {
      const bits2 = vector.m_BitSize;
      this.checkBits(vector, field, 0, vector.m_NumItems);
      const mask = (1 << bits2) - 1 | 0;
      const out = new Int32Array(vector.m_NumItems);
      const read = bitReader(vector.m_Data, 0);
      for (let i2 = 0; i2 < out.length; i2++)
        out[i2] = read(bits2) & mask;
      return out;
    }
    /**
     * Items `start` to `start + count` must lie inside `m_Data` (upstream throws
     * on the first that does not).
     */
    checkBits(vector, field, start, count2) {
      const need = Math.ceil(vector.m_BitSize * (start + count2) / 8);
      if (need > vector.m_Data.length) {
        throw new CorruptError(`${this.owner} m_CompressedMesh.${field}: items ${start} to ${start + count2} of ${vector.m_BitSize} bits need ${need} bytes, and m_Data has ${vector.m_Data.length}`);
      }
    }
    /**
     * Upstream `GetTriangles`: each submesh's indices as a triangle list. A
     * strip drops its degenerate triangles and flips every other one's winding;
     * quads split along their first diagonal. Unlike upstream's, each index is
     * offset by its submesh's `baseVertex`.
     *
     * @throws {CorruptError} for an index a `baseVertex` offsets past the
     * mesh's vertices.
     */
    triangles() {
      return this.mesh.m_SubMeshes.map((subMesh2, i2) => this.offsetTriangles(subMesh2, i2));
    }
    /**
     * One submesh's triangles, each index plus the submesh's `baseVertex`,
     * which Unity adds when it draws (2017.3+, so always set at the 2019.1 floor).
     */
    offsetTriangles(subMesh2, i2) {
      const triangles = this.subMeshTriangles(subMesh2, i2);
      const base = subMesh2.baseVertex ?? 0;
      if (base === 0)
        return triangles;
      const out = new Uint32Array(triangles.length);
      for (let k = 0; k < triangles.length; k++) {
        const index = triangles[k] + base;
        if (index >= this.vertexCount) {
          throw new CorruptError(`${this.owner} submesh ${i2}: index ${index} (${triangles[k]} + baseVertex ${base}) is past the ${this.vertexCount} vertices`);
        }
        out[k] = index;
      }
      return out;
    }
    /** One submesh's part of upstream's `GetTriangles`. */
    subMeshTriangles(subMesh2, i2) {
      const buffer = this.indexBuffer;
      const first = Math.floor(subMesh2.firstByte / (this.mesh.m_IndexFormat === 0 ? 2 : 4));
      const { indexCount, topology } = subMesh2;
      let reads;
      if (topology === GfxPrimitiveType.Triangles)
        reads = Math.ceil(indexCount / 3) * 3;
      else if (topology === GfxPrimitiveType.TriangleStrip)
        reads = indexCount >= 3 ? indexCount : 0;
      else if (topology === GfxPrimitiveType.Quads)
        reads = Math.ceil(indexCount / 4) * 4;
      else {
        throw new UnsupportedError("mesh topology", topology, `${this.owner} submesh ${i2}: only triangles, strips and quads make faces`);
      }
      if (reads > 0 && first + reads > buffer.length) {
        throw new CorruptError(`${this.owner} submesh ${i2}: indices ${first} to ${first + reads} run past the ${buffer.length} of the index buffer`);
      }
      const at = (k) => buffer[first + k];
      if (topology === GfxPrimitiveType.Triangles)
        return buffer.subarray(first, first + reads);
      if (topology === GfxPrimitiveType.Quads) {
        const out2 = new Uint32Array(reads / 4 * 6);
        for (let q = 0; q < reads; q += 4) {
          out2.set([at(q), at(q + 1), at(q + 2), at(q), at(q + 2), at(q + 3)], q / 4 * 6);
        }
        return out2;
      }
      const out = [];
      for (let k = 0; k < reads - 2; k++) {
        const [a, b, c] = [at(k), at(k + 1), at(k + 2)];
        if (a === b || a === c || b === c)
          continue;
        if ((k & 1) === 1)
          out.push(b, a, c);
        else
          out.push(a, b, c);
      }
      return Uint32Array.from(out);
    }
  };
  function newSkin(count2) {
    return Array.from({ length: count2 }, () => ({ weight: [0, 0, 0, 0], boneIndex: [0, 0, 0, 0] }));
  }
  function component(view2, at, format, little) {
    switch (format) {
      case 0:
        return view2.getFloat32(at, little);
      case 1:
        return halfToFloat(view2.getUint16(at, little));
      case 2:
        return f(view2.getUint8(at) / 255);
      case 3:
        return Math.max(f(view2.getInt8(at) / 127), -1);
      case 4:
        return f(view2.getUint16(at, little) / 65535);
      case 5:
        return Math.max(f(view2.getInt16(at, little) / 32767), -1);
      case 6:
      case 7:
        return view2.getUint8(at);
      case 8:
      case 9:
        return view2.getInt16(at, little);
      default:
        return view2.getInt32(at, little);
    }
  }
  function halfToFloat(half) {
    const sign = half & 32768 ? -1 : 1;
    const exponent = half >> 10 & 31;
    const mantissa = half & 1023;
    if (exponent === 0)
      return sign * mantissa * 2 ** -24;
    if (exponent === 31)
      return mantissa ? NaN : sign * Infinity;
    return sign * (1024 + mantissa) * 2 ** (exponent - 25);
  }
  function bitReader(data, position) {
    let index = Math.floor(position / 8);
    let bit = position % 8;
    return (bits2) => {
      let x2 = 0;
      for (let have = 0; have < bits2; ) {
        x2 |= data[index] >> bit << have;
        const take = Math.min(bits2 - have, 8 - bit);
        bit += take;
        have += take;
        if (bit === 8) {
          index++;
          bit = 0;
        }
      }
      return x2;
    };
  }
  function readTexture3D(reader) {
    return readLayered(reader, "Texture3D");
  }
  function readTexture2DArray(reader) {
    return readLayered(reader, "Texture2DArray");
  }
  function readLayered(reader, owner) {
    refuseBefore2019(reader, owner);
    const base = readTexture$1(reader);
    const { version } = reader;
    const array = owner === "Texture2DArray";
    const v2023_2 = atLeast(version, 2023, 2);
    const out = { ...base };
    out.m_ColorSpace = reader.readInt32();
    out.m_Format = reader.readInt32();
    out.m_Width = reader.readInt32();
    out.m_Height = reader.readInt32();
    out.m_Depth = reader.readInt32();
    out.m_MipCount = reader.readInt32();
    if (array && v2023_2)
      out.m_MipsStripped = reader.readInt32();
    out.m_DataSize = reader.readUInt32();
    out.m_TextureSettings = readTextureSettings(reader);
    if (atLeast(version, 2020, 2))
      out.m_UsageMode = reader.readInt32();
    out.m_IsReadable = readBool$3(reader);
    if (array && v2023_2) {
      out.m_IgnoreMipmapLimit = readBool$3(reader);
      reader.align();
      out.m_MipmapLimitGroupName = readStringField(reader, owner, "m_MipmapLimitGroupName");
    }
    reader.align();
    out["image data"] = reader.readBytes(readCount(reader, "image data byte"));
    reader.align();
    out.m_StreamData = readStreamingInfo(reader, owner);
    if (reader.remaining !== 0) {
      throw new CorruptError(`${owner} ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function readFloat3(reader) {
    return { x: reader.readFloat32(), y: reader.readFloat32(), z: reader.readFloat32() };
  }
  function readFloat4(reader) {
    return readVector4(reader);
  }
  function readXForm(reader) {
    return { t: readFloat3(reader), q: readFloat4(reader), s: readFloat3(reader) };
  }
  function readValueArrayConstant(reader, owner) {
    return {
      m_ValueArray: readArray$4(reader, owner, "m_ValueArray", (r) => ({
        m_ID: r.readUInt32(),
        m_Type: r.readUInt32(),
        m_Index: r.readUInt32()
      }))
    };
  }
  function readHumanPose(reader, owner) {
    return {
      m_RootX: readXForm(reader),
      m_LookAtPosition: readFloat3(reader),
      m_LookAtWeight: readFloat4(reader),
      m_GoalArray: readArray$4(reader, owner, "m_GoalArray", (r) => ({
        m_X: readXForm(r),
        m_WeightT: r.readFloat32(),
        m_WeightR: r.readFloat32(),
        m_HintT: readFloat3(r),
        m_HintWeightT: r.readFloat32()
      })),
      m_LeftHandPose: readHandPose(reader, owner),
      m_RightHandPose: readHandPose(reader, owner),
      m_DoFArray: readFloats(reader, owner, "m_DoFArray"),
      m_TDoFArray: readArray$4(reader, owner, "m_TDoFArray", readFloat3)
    };
  }
  function readHandPose(reader, owner) {
    return {
      m_GrabX: readXForm(reader),
      m_DoFArray: readFloats(reader, owner, "m_DoFArray"),
      m_Override: reader.readFloat32(),
      m_CloseOpen: reader.readFloat32(),
      m_InOut: reader.readFloat32(),
      m_Grab: reader.readFloat32()
    };
  }
  function readFloats(reader, owner, what) {
    return readArray$4(reader, owner, what, (r) => r.readFloat32());
  }
  function readInts$1(reader, owner, what) {
    return readArray$4(reader, owner, what, (r) => r.readInt32());
  }
  function readUInts$1(reader, owner, what) {
    return readArray$4(reader, owner, what, (r) => r.readUInt32());
  }
  function animationLayoutVersion(reader, owner) {
    const stripped = reader.version.every((part) => part === 0);
    if (!stripped && !atLeast(reader.version, 2019, 1)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: the ${owner} reader reads Unity 2019.1 and later, the supported floor; readTypeTree() reads an older one`);
    }
    return layoutVersion$2(reader, owner, 2019, 1);
  }
  function readBool$1(reader) {
    return reader.readUInt8() !== 0;
  }
  function readGameObject(reader) {
    animationLayoutVersion(reader, "GameObject");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "GameObject", () => {
      readHeader(reader, out);
      out.m_Tag = reader.readUInt16();
      out.m_IsActive = readBool$1(reader);
      endOfObject(reader, "GameObject");
    });
    return out;
  }
  function readGameObjectName(reader) {
    animationLayoutVersion(reader, "GameObject");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "GameObject", () => readHeader(reader, out));
    return out.m_Name;
  }
  function readHeader(reader, out) {
    out.m_Component = readArray$4(reader, "GameObject", "m_Component", (r) => ({
      component: readPPtr(r)
    }));
    out.m_Layer = reader.readUInt32();
    out.m_Name = readStringField(reader, "GameObject", "m_Name");
  }
  function readMonoBehaviour(reader) {
    if (reader.platform === BuildTarget.NoTarget) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's MonoBehaviour header holds editor-only fields`);
    }
    const base = readEditorExtension(reader);
    const m_GameObject = readPPtr(reader);
    const m_Enabled = reader.readUInt8();
    reader.align();
    return {
      ...base,
      m_GameObject,
      m_Enabled,
      m_Script: readPPtr(reader),
      m_Name: readStringField(reader, "MonoBehaviour", "m_Name")
    };
  }
  function readMonoScript(reader) {
    const { version } = reader;
    if (version.every((part) => part === 0)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: a MonoScript's fields depend on the Unity version, and this file does not record one`);
    }
    if (!atLeast(version, 3, 4)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: no known MonoScript layout before Unity 3.4`);
    }
    if (reader.platform === BuildTarget.NoTarget) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's MonoScript holds editor-only fields`);
    }
    const base = readNamedObject(reader);
    const out = { ...base };
    out.m_ExecutionOrder = reader.readInt32();
    out.m_PropertiesHash = atLeast(version, 5, 0) ? readHash128(reader) : reader.readUInt32();
    out.m_ClassName = readStringField(reader, "MonoScript", "m_ClassName");
    out.m_Namespace = readStringField(reader, "MonoScript", "m_Namespace");
    out.m_AssemblyName = readStringField(reader, "MonoScript", "m_AssemblyName");
    if (!atLeast(version, 2018, 2))
      out.m_IsEditorScript = reader.readUInt8() !== 0;
    if (reader.remaining !== 0) {
      throw new CorruptError(`MonoScript ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function readHash128(reader) {
    const out = {};
    for (let i2 = 0; i2 < 16; i2++)
      out[`bytes[${i2}]`] = reader.readUInt8();
    return out;
  }
  function readShader(reader) {
    const version = layoutVersion$1(reader);
    const out = readNamedObject(reader);
    if (!reader.version.every((part) => part === 0)) {
      readFields$2(reader, version, out);
    } else {
      try {
        readFields$2(reader, version, out);
      } catch (error) {
        if (!(error instanceof CorruptError))
          throw error;
        throw refuse$3(reader, `the object does not fit 2019's Shader layout, the only one format 21 allows (${error.message})`);
      }
    }
    return out;
  }
  function readFields$2(reader, v, out) {
    out.m_ParsedForm = readSerializedShader(reader, v);
    out.platforms = readUInt32s(reader, "platforms");
    const lengths = atLeast(v, 2019, 3) ? (what) => readList(reader, what, (r) => readUInt32s(r, `${what} entry`)) : (what) => readUInt32s(reader, what);
    out.offsets = lengths("offsets");
    out.compressedLengths = lengths("compressedLengths");
    out.decompressedLengths = lengths("decompressedLengths");
    out.compressedBlob = readByteArray(reader, "compressedBlob");
    if (since(v, [2022, 2, 0], [2021, 3, 12], [2022, 1, 21])) {
      out.stageCounts = readUInt32s(reader, "stageCounts");
    }
    out.m_Dependencies = readList(reader, "m_Dependencies", readPPtr);
    out.m_NonModifiableTextures = readList(reader, "m_NonModifiableTextures", (r) => [
      readString(r, "m_NonModifiableTextures name"),
      readPPtr(r)
    ]);
    out.m_ShaderIsBaked = readBool(reader, true);
    if (atLeast(v, 6e3, 0))
      out.m_AssetGUID = readGUID(reader);
    if (atLeast(v, 6e3, 3))
      out.m_AssetLocalIdentifierInFile = reader.readInt64();
    endOfObject(reader, "Shader");
  }
  function layoutVersion$1(reader) {
    const { version, format } = reader;
    let layout = version;
    if (version.every((part) => part === 0)) {
      if (format !== SerializedFileFormatVersion.StoresTypeDependencies) {
        throw refuse$3(reader, `a Shader's layout depends on the Unity version, which this format ${format} file does not record, and its bytes cannot decide it`);
      }
      layout = [2019, 4, 0, 0];
    } else if (!atLeast(version, 2019, 1)) {
      throw refuse$3(reader, "Shaders before Unity 2019.1 are not supported");
    }
    if (reader.platform === BuildTarget.NoTarget) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's Shader has another layout`);
    }
    return layout;
  }
  function since(v, mainline, ...backports) {
    if (atLeast(v, ...mainline))
      return true;
    return backports.some(([major, minor, patch]) => v[0] === major && v[1] === minor && v[2] >= patch);
  }
  var hasProgramParameters = (v) => since(v, [2021, 1, 1], [2020, 3, 2]);
  function readSerializedShader(reader, v) {
    const out = {
      m_PropInfo: { m_Props: readList(reader, "m_Props", readProperty) },
      m_SubShaders: readList(reader, "m_SubShaders", (r) => ({
        m_Passes: readList(r, "m_Passes", (p) => readPass(p, v)),
        m_Tags: readTagMap(r),
        m_LOD: r.readInt32()
      }))
    };
    if (atLeast(v, 2021, 2)) {
      out.m_KeywordNames = readStrings$1(reader, "m_KeywordNames");
      out.m_KeywordFlags = readByteArray(reader, "m_KeywordFlags");
    }
    out.m_Name = readString(reader, "m_ParsedForm.m_Name");
    out.m_CustomEditorName = readString(reader, "m_CustomEditorName");
    out.m_FallbackName = readString(reader, "m_FallbackName");
    out.m_Dependencies = readList(reader, "m_ParsedForm.m_Dependencies", (r) => ({
      from: readString(r, "m_Dependencies from"),
      to: readString(r, "m_Dependencies to")
    }));
    if (atLeast(v, 2021, 1)) {
      out.m_CustomEditorForRenderPipelines = readList(reader, "m_CustomEditorForRenderPipelines", (r) => ({
        customEditorName: readString(r, "customEditorName"),
        renderPipelineType: readString(r, "renderPipelineType")
      }));
    }
    out.m_DisableNoSubshadersMessage = readBool(reader, true);
    return out;
  }
  function readProperty(reader) {
    return {
      m_Name: readString(reader, "m_Props m_Name"),
      m_Description: readString(reader, "m_Description"),
      m_Attributes: readStrings$1(reader, "m_Attributes"),
      m_Type: reader.readInt32(),
      m_Flags: reader.readUInt32(),
      "m_DefValue[0]": reader.readFloat32(),
      "m_DefValue[1]": reader.readFloat32(),
      "m_DefValue[2]": reader.readFloat32(),
      "m_DefValue[3]": reader.readFloat32(),
      m_DefTexture: {
        m_DefaultName: readString(reader, "m_DefaultName"),
        m_TexDim: reader.readInt32()
      }
    };
  }
  function readPass(reader, v) {
    const out = {};
    if (atLeast(v, 2020, 2) && !atLeast(v, 2023, 1)) {
      out.m_EditorDataHash = readList(reader, "m_EditorDataHash", readHash128);
      out.m_Platforms = readByteArray(reader, "m_Platforms");
      if (!atLeast(v, 2021, 2)) {
        out.m_LocalKeywordMask = readUInt16s(reader, "m_LocalKeywordMask");
        out.m_GlobalKeywordMask = readUInt16s(reader, "m_GlobalKeywordMask");
      }
    }
    out.m_NameIndices = readList(reader, "m_NameIndices", (r) => [
      readString(r, "m_NameIndices name"),
      r.readInt32()
    ]);
    out.m_Type = reader.readInt32();
    out.m_State = readState(reader, v);
    out.m_ProgramMask = reader.readUInt32();
    out.progVertex = readProgram(reader, v);
    out.progFragment = readProgram(reader, v);
    out.progGeometry = readProgram(reader, v);
    out.progHull = readProgram(reader, v);
    out.progDomain = readProgram(reader, v);
    if (atLeast(v, 2019, 3))
      out.progRayTracing = readProgram(reader, v);
    out.m_HasInstancingVariant = readBool(reader, false);
    out.m_HasProceduralInstancingVariant = readBool(reader, false);
    reader.align();
    out.m_UseName = readString(reader, "m_UseName");
    out.m_Name = readString(reader, "m_Name");
    out.m_TextureName = readString(reader, "m_TextureName");
    out.m_Tags = readTagMap(reader);
    if (atLeast(v, 2021, 2) && !atLeast(v, 2022, 1)) {
      out.m_SerializedKeywordStateMask = readUInt16s(reader, "m_SerializedKeywordStateMask");
    }
    return out;
  }
  function readState(reader, v) {
    const value = () => readFloatValue(reader);
    const stencil = () => ({
      pass: value(),
      fail: value(),
      zFail: value(),
      comp: value()
    });
    const blend = () => ({
      srcBlend: value(),
      destBlend: value(),
      srcBlendAlpha: value(),
      destBlendAlpha: value(),
      blendOp: value(),
      blendOpAlpha: value(),
      colMask: value()
    });
    const out = {
      m_Name: readString(reader, "m_State m_Name"),
      rtBlend0: blend(),
      rtBlend1: blend(),
      rtBlend2: blend(),
      rtBlend3: blend(),
      rtBlend4: blend(),
      rtBlend5: blend(),
      rtBlend6: blend(),
      rtBlend7: blend()
    };
    out.rtSeparateBlend = readBool(reader, true);
    out.zClip = value();
    out.zTest = value();
    out.zWrite = value();
    out.culling = value();
    if (atLeast(v, 2020, 1))
      out.conservative = value();
    out.offsetFactor = value();
    out.offsetUnits = value();
    out.alphaToMask = value();
    out.stencilOp = stencil();
    out.stencilOpFront = stencil();
    out.stencilOpBack = stencil();
    out.stencilReadMask = value();
    out.stencilWriteMask = value();
    out.stencilRef = value();
    out.fogStart = value();
    out.fogEnd = value();
    out.fogDensity = value();
    out.fogColor = {
      x: value(),
      y: value(),
      z: value(),
      w: value(),
      name: readString(reader, "fogColor name")
    };
    out.fogMode = reader.readInt32();
    out.gpuProgramID = reader.readInt32();
    out.m_Tags = readTagMap(reader);
    out.m_LOD = reader.readInt32();
    out.lighting = readBool(reader, true);
    return out;
  }
  function readFloatValue(reader) {
    return { val: reader.readFloat32(), name: readString(reader, "float value name") };
  }
  function readProgram(reader, v) {
    const out = {
      m_SubPrograms: readList(reader, "m_SubPrograms", (r) => readSubProgram(r, v))
    };
    if (since(v, [2022, 2, 0], [2021, 3, 10], [2022, 1, 13])) {
      out.m_PlayerSubPrograms = readList(reader, "m_PlayerSubPrograms", (r) => readList(r, "m_PlayerSubPrograms entry", (p) => ({
        m_BlobIndex: p.readUInt32(),
        m_KeywordIndices: readUInt16s(p, "m_PlayerSubPrograms m_KeywordIndices"),
        m_ShaderRequirements: p.readInt64(),
        m_GpuProgramType: readInt8Aligned(p)
      })));
      out.m_ParameterBlobIndices = readList(reader, "m_ParameterBlobIndices", (r) => readUInt32s(r, "m_ParameterBlobIndices entry"));
    }
    if (hasProgramParameters(v))
      out.m_CommonParameters = readParameters(reader, v);
    if (atLeast(v, 2022, 1)) {
      out.m_SerializedKeywordStateMask = readUInt16s(reader, "m_SerializedKeywordStateMask");
    }
    return out;
  }
  function readSubProgram(reader, v) {
    const m_BlobIndex = reader.readUInt32();
    const m_Channels = readList(reader, "m_Channels", (r) => ({
      source: r.readInt8(),
      target: r.readInt8()
    }));
    reader.align();
    const m_SourceMap = reader.readInt32();
    const out = { m_BlobIndex, m_Channels: { m_Channels, m_SourceMap } };
    if (!atLeast(v, 2021, 2)) {
      out.m_GlobalKeywordIndices = readUInt16s(reader, "m_GlobalKeywordIndices");
      out.m_LocalKeywordIndices = readUInt16s(reader, "m_LocalKeywordIndices");
    } else {
      out.m_KeywordIndices = readUInt16s(reader, "m_KeywordIndices");
    }
    out.m_ShaderHardwareTier = reader.readInt8();
    out.m_GpuProgramType = readInt8Aligned(reader);
    if (hasProgramParameters(v)) {
      out.m_Parameters = readParameters(reader, v);
    } else {
      Object.assign(out, readParameters(reader, v));
    }
    out.m_ShaderRequirements = atLeast(v, 2021, 1) ? reader.readInt64() : reader.readInt32();
    return out;
  }
  function readParameters(reader, v) {
    const out = {
      m_VectorParams: readList(reader, "m_VectorParams", (r) => readVector(r, v)),
      m_MatrixParams: readList(reader, "m_MatrixParams", (r) => readMatrix(r, v)),
      m_TextureParams: readList(reader, "m_TextureParams", (r) => readTexture(r, v)),
      m_BufferParams: readList(reader, "m_BufferParams", (r) => readBufferBinding(r, v)),
      m_ConstantBuffers: readList(reader, "m_ConstantBuffers", (r) => readConstantBuffer(r, v)),
      m_ConstantBufferBindings: readList(reader, "m_ConstantBufferBindings", (r) => readBufferBinding(r, v)),
      m_UAVParams: readList(reader, "m_UAVParams", (r) => readUAV(r, v))
    };
    out.m_Samplers = readList(reader, "m_Samplers", (r) => {
      const sampler = r.readUInt32();
      return atLeast(v, 6e3, 6) ? { sampler, m_Binding: readBinding(r) } : { sampler, bindPoint: r.readInt32() };
    });
    return out;
  }
  function readIndex(reader, v) {
    return atLeast(v, 6e3, 6) ? { m_OffsetInConstantBuffer: reader.readInt32() } : { m_Index: reader.readInt32() };
  }
  function readVector(reader, v) {
    return {
      m_NameIndex: reader.readInt32(),
      ...readIndex(reader, v),
      m_ArraySize: reader.readInt32(),
      m_Type: reader.readInt8(),
      m_Dim: readInt8Aligned(reader)
    };
  }
  function readMatrix(reader, v) {
    return {
      m_NameIndex: reader.readInt32(),
      ...readIndex(reader, v),
      m_ArraySize: reader.readInt32(),
      m_Type: reader.readInt8(),
      m_RowCount: readInt8Aligned(reader)
    };
  }
  function readTexture(reader, v) {
    const out = { m_NameIndex: reader.readInt32() };
    if (atLeast(v, 6e3, 6)) {
      out.m_Binding = readBinding(reader);
      out.m_SamplerBinding = readBinding(reader);
    } else {
      out.m_Index = reader.readInt32();
      out.m_SamplerIndex = reader.readInt32();
    }
    out.m_MultiSampled = readBool(reader, false);
    out.m_Dim = readInt8Aligned(reader);
    return out;
  }
  function readBufferBinding(reader, v) {
    const out = { m_NameIndex: reader.readInt32() };
    if (atLeast(v, 6e3, 6))
      out.m_Binding = readBinding(reader);
    else
      out.m_Index = reader.readInt32();
    if (atLeast(v, 2020, 1))
      out.m_ArraySize = reader.readInt32();
    if (atLeast(v, 6e3, 6))
      out.m_ResourceType = reader.readInt32();
    return out;
  }
  function readConstantBuffer(reader, v) {
    const out = {
      m_NameIndex: reader.readInt32(),
      m_MatrixParams: readList(reader, "m_MatrixParams", (r) => readMatrix(r, v)),
      m_VectorParams: readList(reader, "m_VectorParams", (r) => readVector(r, v))
    };
    out.m_StructParams = readList(reader, "m_StructParams", (r) => ({
      m_NameIndex: r.readInt32(),
      ...readIndex(r, v),
      m_ArraySize: r.readInt32(),
      m_StructSize: r.readInt32(),
      m_VectorMembers: readList(r, "m_VectorMembers", (m) => readVector(m, v)),
      m_MatrixMembers: readList(r, "m_MatrixMembers", (m) => readMatrix(m, v))
    }));
    out.m_Size = reader.readInt32();
    if (hasProgramParameters(v))
      out.m_IsPartialCB = readBool(reader, true);
    return out;
  }
  function readUAV(reader, v) {
    const m_NameIndex = reader.readInt32();
    return atLeast(v, 6e3, 6) ? { m_NameIndex, m_Binding: readBinding(reader), m_OriginalBinding: readBinding(reader) } : { m_NameIndex, m_Index: reader.readInt32(), m_OriginalIndex: reader.readInt32() };
  }
  function readBinding(reader) {
    return { m_EncodedData: reader.readUInt32(), m_Slot: reader.readUInt32() };
  }
  function readTagMap(reader) {
    return {
      tags: readList(reader, "tags", (r) => [
        readString(r, "tag name"),
        readString(r, "tag value")
      ])
    };
  }
  function readList(reader, what, element) {
    return readArray$4(reader, "Shader", what, element);
  }
  function readString(reader, what) {
    return readStringField(reader, "Shader", what);
  }
  function readStrings$1(reader, what) {
    return readList(reader, what, (r) => readString(r, `${what} element`));
  }
  function readByteArray(reader, what) {
    const bytes = reader.readBytes(readCount(reader, `Shader ${reader.pathId} ${what} byte`));
    reader.align();
    return bytes;
  }
  function readUInt16s(reader, what) {
    const out = readList(reader, what, (r) => r.readUInt16());
    reader.align();
    return out;
  }
  function readUInt32s(reader, what) {
    return readList(reader, what, (r) => r.readUInt32());
  }
  function readInt8Aligned(reader) {
    const value = reader.readInt8();
    reader.align();
    return value;
  }
  function readBool(reader, aligned) {
    const value = reader.readUInt8() !== 0;
    if (aligned)
      reader.align();
    return value;
  }
  function refuse$3(reader, why) {
    const hint = `object ${reader.pathId}: ${why}`;
    return new UnsupportedError("Unity version", reader.unityVersion, hint);
  }
  var ALIGN_BYTES = 16384;
  var BYTE_TYPES = /* @__PURE__ */ new Set(["UInt8", "SInt8", "char"]);
  var suppliers = /* @__PURE__ */ new WeakMap();
  function setTypeTreeSupplier(reader, supply) {
    suppliers.set(reader, supply);
  }
  function typeTreeOf(reader) {
    const own = reader.serializedType?.nodes;
    if (own && own.length > 0)
      return { nodes: own };
    return suppliers.get(reader)?.() ?? null;
  }
  function readTypeTree(reader) {
    const found = typeTreeOf(reader);
    if (found === null) {
      throw new UnsupportedError("object without a type tree", `class ${reader.type}, path id ${reader.pathId}`, "the file was built without type trees");
    }
    const walk = { reader, refTrees: /* @__PURE__ */ new Map(), classHasRegistry: false, script: found.script };
    try {
      reader.position = 0;
      const value = readClass(walk, tree(found.nodes), 0);
      if (reader.position !== reader.byteSize) {
        throw new CorruptError(`type tree of object ${reader.pathId} (class ${reader.type}) read ${reader.position} bytes but expected ${reader.byteSize} bytes`);
      }
      return value;
    } catch (error) {
      if (found.script === void 0 || !(error instanceof CorruptError))
        throw error;
      throw new CorruptError(`supplied type tree of script ${found.script} does not fit object ${reader.pathId}: ` + error.message);
    }
  }
  function readTypeTreeName(reader) {
    const nodes = typeTreeOf(reader)?.nodes;
    if (nodes === void 0)
      return void 0;
    let t = trees.get(nodes);
    if (!t) {
      t = tree(nodes);
      trees.set(nodes, t);
    }
    let at = -1;
    for (let c = 1; c < t.end[0]; c = t.end[c]) {
      if (t.nodes[c].name === "m_Name" && t.nodes[c].type === "string") {
        at = c;
        break;
      }
    }
    if (at < 0)
      return void 0;
    const walk = { reader, refTrees: /* @__PURE__ */ new Map(), classHasRegistry: false, script: void 0 };
    reader.position = 0;
    for (let c = 1; c < at; c = t.end[c]) {
      const child = t.nodes[c];
      if (child.type === "ManagedReferencesRegistry") {
        if (walk.classHasRegistry)
          continue;
        walk.classHasRegistry = true;
      }
      readValue(walk, t, c);
    }
    return readValue(walk, t, at);
  }
  var trees = /* @__PURE__ */ new WeakMap();
  function tree(nodes) {
    const end = new Array(nodes.length);
    const open = [];
    for (let i2 = 0; i2 < nodes.length; i2++) {
      const level = nodes[i2].level;
      while (open.length > 0 && nodes[open[open.length - 1]].level >= level) {
        end[open.pop()] = i2;
      }
      open.push(i2);
    }
    for (const i2 of open)
      end[i2] = nodes.length;
    return { nodes, end };
  }
  function readValue(walk, t, i2) {
    const { reader } = walk;
    const node = t.nodes[i2];
    let align = (node.metaFlag & ALIGN_BYTES) !== 0;
    let value;
    switch (node.type) {
      case "SInt8":
        value = reader.readInt8();
        break;
      case "UInt8":
      // Upstream reads 2 bytes (a C# char); the node is 1 byte, as UnityPy reads it.
      case "char":
        value = reader.readUInt8();
        break;
      case "short":
      case "SInt16":
        value = reader.readInt16();
        break;
      case "UInt16":
      case "unsigned short":
        value = reader.readUInt16();
        break;
      case "int":
      case "SInt32":
        value = reader.readInt32();
        break;
      case "UInt32":
      case "unsigned int":
      case "Type*":
        value = reader.readUInt32();
        break;
      case "long long":
      case "SInt64":
        value = reader.readInt64();
        break;
      case "UInt64":
      case "unsigned long long":
      case "FileSize":
        value = reader.readUInt64();
        break;
      case "float":
        value = reader.readFloat32();
        break;
      case "double":
        value = reader.readFloat64();
        break;
      case "bool":
        value = reader.readUInt8() !== 0;
        break;
      case "string":
        value = reader.readAlignedString();
        break;
      case "TypelessData":
        value = reader.readBytes(readCount(reader, `"${node.name}" TypelessData byte`));
        break;
      default: {
        const child = i2 + 1;
        if (child < t.end[i2] && t.nodes[child].type === "Array") {
          if ((t.nodes[child].metaFlag & ALIGN_BYTES) !== 0)
            align = true;
          value = readArray$3(walk, t, child, node.type === "map");
        } else if (node.type === "pair") {
          value = readPair(walk, t, i2);
        } else if (node.type === "ReferencedObject") {
          value = readReferencedObject(walk, t, i2).value;
        } else if (node.type === "ManagedReferencesRegistry") {
          value = readRegistry(walk, t, i2);
        } else if (node.type === "EntityId" && child >= t.end[i2]) {
          value = readEntityId(walk.reader, node);
        } else {
          value = readClass(walk, t, i2);
        }
      }
    }
    if (align)
      reader.align(4);
    return value;
  }
  function readEntityId(reader, node) {
    if (node.byteSize === 4)
      return reader.readInt32();
    if (node.byteSize === 8)
      return reader.readUInt64();
    throw new UnsupportedError("EntityId size", node.byteSize, `"${node.name}" of object ${reader.pathId}: Unity writes 4 or 8 bytes`);
  }
  function readClass(walk, t, i2) {
    const outer = walk.classHasRegistry;
    const out = {};
    for (let c = i2 + 1; c < t.end[i2]; c = t.end[c]) {
      const child = t.nodes[c];
      if (child.type === "ManagedReferencesRegistry") {
        if (walk.classHasRegistry)
          continue;
        walk.classHasRegistry = true;
      }
      setField(out, child.name, readValue(walk, t, c));
    }
    walk.classHasRegistry = outer;
    return out;
  }
  function readArray$3(walk, t, arrayIndex, isMap) {
    const { reader } = walk;
    const sizeIndex = arrayIndex + 1;
    const arrayEnd = t.end[arrayIndex];
    const element = sizeIndex < arrayEnd ? t.end[sizeIndex] : arrayEnd;
    if (element >= arrayEnd) {
      throw new CorruptError(`type tree Array "${t.nodes[arrayIndex].name}" lacks its size or element node`);
    }
    const elementNode = t.nodes[element];
    const count2 = readCount(reader, `"${t.nodes[arrayIndex - 1].name}" array element`);
    if (BYTE_TYPES.has(elementNode.type) && (elementNode.metaFlag & ALIGN_BYTES) === 0) {
      return reader.readBytes(count2);
    }
    const values = [];
    for (let k = 0; k < count2; k++) {
      const pairOfMap = isMap && elementNode.type === "pair";
      values.push(pairOfMap ? readPair(walk, t, element) : readValue(walk, t, element));
    }
    return values;
  }
  function readPair(walk, t, i2) {
    const first = i2 + 1;
    const second = t.end[first];
    if (first >= t.end[i2] || second >= t.end[i2]) {
      throw new CorruptError(`type tree pair "${t.nodes[i2].name}" lacks its first or second node`);
    }
    return [readValue(walk, t, first), readValue(walk, t, second)];
  }
  var TERMINUS = { class: "Terminus", ns: "UnityEngine.DMAT", asm: "FAKE_ASM" };
  function readReferencedObject(walk, t, i2) {
    const out = {};
    for (let c = i2 + 1; c < t.end[i2]; c = t.end[c]) {
      const child = t.nodes[c];
      if (child.type !== "ReferencedObjectData") {
        setField(out, child.name, readValue(walk, t, c));
        continue;
      }
      const type = out.type;
      const cls = type?.class;
      const ns = type?.ns;
      const asm = type?.asm;
      if (cls === TERMINUS.class && ns === TERMINUS.ns && asm === TERMINUS.asm) {
        return { value: out, terminus: true };
      }
      if (cls === "")
        continue;
      setField(out, child.name, readRefData(walk, cls, ns, asm));
    }
    return { value: out, terminus: false };
  }
  function readRefData(walk, cls, ns, asm) {
    const { reader } = walk;
    if (walk.script !== void 0) {
      throw new UnsupportedError("[SerializeReference] data without a type tree", walk.script, `object ${reader.pathId} references "${String(cls)}" "${String(ns)}" "${String(asm)}"`);
    }
    const refType = reader.refTypes.find((r) => r.className === cls && r.namespace === ns && r.assemblyName === asm);
    if (!refType) {
      throw new CorruptError(`object ${reader.pathId} references [SerializeReference] type "${String(cls)}" "${String(ns)}" "${String(asm)}", which the file does not declare`);
    }
    if (refType.nodes === null || refType.nodes.length === 0) {
      throw new UnsupportedError("ref type without a type tree", String(cls));
    }
    let t = walk.refTrees.get(refType);
    if (!t) {
      t = tree(refType.nodes);
      walk.refTrees.set(refType, t);
    }
    return readValue(walk, t, 0);
  }
  function readRegistry(walk, t, i2) {
    const out = {};
    for (let c = i2 + 1; c < t.end[i2]; c = t.end[c]) {
      const child = t.nodes[c];
      if (child.type !== "ReferencedObject") {
        setField(out, child.name, readValue(walk, t, c));
        continue;
      }
      const align = (child.metaFlag & ALIGN_BYTES) !== 0;
      for (let k = 0; ; k++) {
        const entry = readReferencedObject(walk, t, c);
        if (align)
          walk.reader.align(4);
        if (entry.terminus)
          break;
        setField(out, k.toString(16).toUpperCase().padStart(8, "0"), entry.value);
      }
    }
    return out;
  }
  function setField(target, name, value) {
    if (name === "__proto__") {
      Object.defineProperty(target, name, {
        value,
        enumerable: true,
        writable: true,
        configurable: true
      });
    } else {
      target[name] = value;
    }
  }
  function readAnimation(reader) {
    const version = animationLayoutVersion(reader, "Animation");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "Animation", () => readAnimationFields(reader, version, out));
    return out;
  }
  function readAnimationFields(reader, version, out) {
    out.m_GameObject = readPPtr(reader);
    out.m_Enabled = reader.readUInt8();
    reader.align();
    out.m_Animation = readPPtr(reader);
    out.m_Animations = readArray$4(reader, "Animation", "m_Animations", readPPtr);
    out.m_WrapMode = reader.readInt32();
    out.m_PlayAutomatically = readBool$1(reader);
    out.m_AnimatePhysics = readBool$1(reader);
    reader.align();
    if (atLeast(version, 2023, 1))
      out.m_UpdateMode = reader.readInt32();
    out.m_CullingType = reader.readInt32();
    endOfObject(reader, "Animation");
  }
  var OWNER$2 = "AnimationClip";
  function readAnimationClip(reader) {
    const version = animationLayoutVersion(reader, OWNER$2);
    const out = readNamedObject(reader);
    assumingLayout(reader, OWNER$2, () => readClipFields(reader, version, out));
    return out;
  }
  function readClipFields(reader, version, out) {
    out.m_Legacy = readBool$1(reader);
    out.m_Compressed = readBool$1(reader);
    out.m_UseHighQualityCurve = readBool$1(reader);
    reader.align();
    out.m_RotationCurves = curves(reader, "m_RotationCurves", (r) => ({
      curve: readCurve(r, readFloat4),
      path: readStringField(r, OWNER$2, "path")
    }));
    out.m_CompressedRotationCurves = curves(reader, "m_CompressedRotationCurves", (r) => {
      const m_Path = readStringField(r, OWNER$2, "m_Path");
      const m_Times = {
        m_NumItems: r.readUInt32(),
        m_Data: readBytes(r, "m_Times"),
        m_BitSize: readUInt8Aligned(r)
      };
      const m_Values = { m_NumItems: r.readUInt32(), m_Data: readBytes(r, "m_Values") };
      const m_Slopes = {
        m_NumItems: r.readUInt32(),
        m_Range: r.readFloat32(),
        m_Start: r.readFloat32(),
        m_Data: readBytes(r, "m_Slopes"),
        m_BitSize: readUInt8Aligned(r)
      };
      return {
        m_Path,
        m_Times,
        m_Values,
        m_Slopes,
        m_PreInfinity: r.readInt32(),
        m_PostInfinity: r.readInt32()
      };
    });
    const vector3Curve = (r) => ({
      curve: readCurve(r, readFloat3),
      path: readStringField(r, OWNER$2, "path")
    });
    out.m_EulerCurves = curves(reader, "m_EulerCurves", vector3Curve);
    out.m_PositionCurves = curves(reader, "m_PositionCurves", vector3Curve);
    out.m_ScaleCurves = curves(reader, "m_ScaleCurves", vector3Curve);
    const flags = atLeast(version, 2022, 2);
    out.m_FloatCurves = curves(reader, "m_FloatCurves", (r) => {
      const curve = {
        curve: readCurve(r, (k) => k.readFloat32()),
        attribute: readStringField(r, OWNER$2, "attribute"),
        path: readStringField(r, OWNER$2, "path"),
        classID: r.readUInt32(),
        script: readPPtr(r)
      };
      if (flags)
        curve.flags = r.readInt32();
      return curve;
    });
    out.m_PPtrCurves = curves(reader, "m_PPtrCurves", (r) => {
      const keys = readArray$4(r, OWNER$2, "curve", (k) => ({ time: k.readFloat32(), value: readPPtr(k) }));
      r.align();
      const curve = {
        curve: keys,
        attribute: readStringField(r, OWNER$2, "attribute"),
        path: readStringField(r, OWNER$2, "path"),
        classID: r.readUInt32(),
        script: readPPtr(r)
      };
      if (flags)
        curve.flags = r.readInt32();
      return curve;
    });
    out.m_SampleRate = reader.readFloat32();
    out.m_WrapMode = reader.readInt32();
    out.m_Bounds = { m_Center: readFloat3(reader), m_Extent: readFloat3(reader) };
    out.m_MuscleClipSize = reader.readUInt32();
    out.m_MuscleClip = readMuscleClip(reader, version);
    out.m_ClipBindingConstant = readBindings(reader, version);
    out.m_HasGenericRootTransform = readBool$1(reader);
    out.m_HasMotionFloatCurves = readBool$1(reader);
    reader.align();
    out.m_Events = curves(reader, "m_Events", (r) => ({
      time: r.readFloat32(),
      functionName: readStringField(r, OWNER$2, "functionName"),
      data: readStringField(r, OWNER$2, "data"),
      objectReferenceParameter: readPPtr(r),
      floatParameter: r.readFloat32(),
      intParameter: r.readInt32(),
      messageOptions: r.readInt32()
    }));
    endOfObject(reader, OWNER$2);
  }
  function curves(reader, what, element) {
    const out = readArray$4(reader, OWNER$2, what, element);
    reader.align();
    return out;
  }
  function readCurve(reader, value) {
    const m_Curve = readArray$4(reader, OWNER$2, "m_Curve", (r) => ({
      time: r.readFloat32(),
      value: value(r),
      inSlope: value(r),
      outSlope: value(r),
      weightedMode: r.readInt32(),
      inWeight: value(r),
      outWeight: value(r)
    }));
    reader.align();
    return {
      m_Curve,
      m_PreInfinity: reader.readInt32(),
      m_PostInfinity: reader.readInt32(),
      m_RotationOrder: reader.readInt32()
    };
  }
  function readBytes(reader, what) {
    const bytes = reader.readBytes(readCount(reader, `${OWNER$2} ${reader.pathId} ${what} byte`));
    reader.align();
    return bytes;
  }
  function readUInt8Aligned(reader) {
    const value = reader.readUInt8();
    reader.align();
    return value;
  }
  function readMuscleClip(reader, version) {
    const head = {
      m_DeltaPose: readHumanPose(reader, OWNER$2),
      m_StartX: readXForm(reader),
      m_StopX: readXForm(reader),
      m_LeftFootStartX: readXForm(reader),
      m_RightFootStartX: readXForm(reader),
      m_AverageSpeed: readFloat3(reader)
    };
    const data = readUInts$1(reader, OWNER$2, "m_StreamedClip.data");
    const m_StreamedClip = splitCurveCount(version) ? { data, curveCount: reader.readUInt16(), discreteCurveCount: reader.readUInt16() } : { data, curveCount: reader.readUInt32() };
    const m_DenseClip = {
      m_FrameCount: reader.readInt32(),
      m_CurveCount: reader.readUInt32(),
      m_SampleRate: reader.readFloat32(),
      m_BeginTime: reader.readFloat32(),
      m_SampleArray: readFloats(reader, OWNER$2, "m_SampleArray")
    };
    const clip = {
      ...head,
      m_Clip: {
        data: {
          m_StreamedClip,
          m_DenseClip,
          m_ConstantClip: { data: readFloats(reader, OWNER$2, "m_ConstantClip.data") }
        }
      },
      m_StartTime: reader.readFloat32(),
      m_StopTime: reader.readFloat32(),
      m_OrientationOffsetY: reader.readFloat32(),
      m_Level: reader.readFloat32(),
      m_CycleOffset: reader.readFloat32(),
      m_AverageAngularSpeed: reader.readFloat32(),
      m_IndexArray: readInts$1(reader, OWNER$2, "m_IndexArray"),
      m_ValueArrayDelta: readArray$4(reader, OWNER$2, "m_ValueArrayDelta", (r) => ({
        m_Start: r.readFloat32(),
        m_Stop: r.readFloat32()
      })),
      m_ValueArrayReferencePose: readFloats(reader, OWNER$2, "m_ValueArrayReferencePose"),
      m_Mirror: readBool$1(reader),
      m_LoopTime: readBool$1(reader),
      m_LoopBlend: readBool$1(reader),
      m_LoopBlendOrientation: readBool$1(reader),
      m_LoopBlendPositionY: readBool$1(reader),
      m_LoopBlendPositionXZ: readBool$1(reader),
      m_StartAtOrigin: readBool$1(reader),
      m_KeepOriginalOrientation: readBool$1(reader),
      m_KeepOriginalPositionY: readBool$1(reader),
      m_KeepOriginalPositionXZ: readBool$1(reader),
      m_HeightFromFeet: readBool$1(reader)
    };
    reader.align();
    return clip;
  }
  function splitCurveCount(version) {
    return patchFrom(version, 2022, 3, 19) || patchFrom(version, 2023, 2, 8) || atLeast(version, 2023, 3);
  }
  function readBindings(reader, version) {
    const genericBindings = readArray$4(reader, OWNER$2, "genericBindings", (r) => {
      const binding2 = {
        path: r.readUInt32(),
        attribute: r.readUInt32(),
        script: readPPtr(r),
        typeID: r.readInt32(),
        customType: r.readUInt8(),
        isPPtrCurve: r.readUInt8()
      };
      if (atLeast(version, 2022, 1))
        binding2.isIntCurve = r.readUInt8();
      if (atLeast(version, 2022, 2))
        binding2.isSerializeReferenceCurve = r.readUInt8();
      if (atLeast(version, 6e3, 5))
        binding2.metaData = r.readUInt16();
      r.align();
      return binding2;
    });
    reader.align();
    const pptrCurveMapping = readArray$4(reader, OWNER$2, "pptrCurveMapping", readPPtr);
    reader.align();
    return { genericBindings, pptrCurveMapping };
  }
  function readAnimator(reader) {
    const version = animationLayoutVersion(reader, "Animator");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "Animator", () => readAnimatorFields(reader, version, out));
    return out;
  }
  function readAnimatorFields(reader, version, out) {
    out.m_GameObject = readPPtr(reader);
    out.m_Enabled = reader.readUInt8();
    reader.align();
    out.m_Avatar = readPPtr(reader);
    out.m_Controller = readPPtr(reader);
    out.m_CullingMode = reader.readInt32();
    out.m_UpdateMode = reader.readInt32();
    out.m_ApplyRootMotion = readBool$1(reader);
    out.m_LinearVelocityBlending = readBool$1(reader);
    if (patchFrom(version, 2020, 3, 43) || atLeast(version, 2021, 2)) {
      out.m_StabilizeFeet = readBool$1(reader);
    }
    if (atLeast(version, 2023, 1))
      out.m_AnimatePhysics = readBool$1(reader);
    reader.align();
    out.m_HasTransformHierarchy = readBool$1(reader);
    out.m_AllowConstantClipSamplingOptimization = readBool$1(reader);
    const renamed = patchFrom(version, 2020, 3, 43) || patchFrom(version, 2021, 3, 16) || patchFrom(version, 2022, 1, 24) || atLeast(version, 2022, 2);
    if (renamed)
      out.m_KeepAnimatorStateOnDisable = readBool$1(reader);
    else
      out.m_KeepAnimatorControllerStateOnDisable = readBool$1(reader);
    if (patchFrom(version, 2020, 3, 46) || patchFrom(version, 2021, 3, 20) || atLeast(version, 2022, 2, 9)) {
      out.m_WriteDefaultValuesOnDisable = readBool$1(reader);
    }
    reader.align();
    endOfObject(reader, "Animator");
  }
  function readAvatar(reader) {
    animationLayoutVersion(reader, "Avatar");
    const out = readNamedObject(reader);
    assumingLayout(reader, "Avatar", () => {
      out.m_AvatarSize = reader.readUInt32();
      out.m_Avatar = readAvatarConstant(reader);
      out.m_TOS = readTOS(reader, "Avatar");
      out.m_HumanDescription = readHumanDescription(reader);
      endOfObject(reader, "Avatar");
    });
    return out;
  }
  function readTOS(reader, owner) {
    return readArray$4(reader, owner, "m_TOS", (r) => [
      r.readUInt32(),
      readStringField(r, owner, "m_TOS")
    ]);
  }
  var OWNER$1 = "Avatar";
  function readAvatarConstant(reader) {
    return {
      m_AvatarSkeleton: { data: readSkeleton(reader) },
      m_AvatarSkeletonPose: { data: readSkeletonPose(reader) },
      m_DefaultPose: { data: readSkeletonPose(reader) },
      m_SkeletonNameIDArray: readUInts(reader, "m_SkeletonNameIDArray"),
      m_Human: { data: readHuman(reader) },
      m_HumanSkeletonIndexArray: readInts(reader, "m_HumanSkeletonIndexArray"),
      m_HumanSkeletonReverseIndexArray: readInts(reader, "m_HumanSkeletonReverseIndexArray"),
      m_RootMotionBoneIndex: reader.readInt32(),
      m_RootMotionBoneX: readXForm(reader),
      m_RootMotionSkeleton: { data: readSkeleton(reader) },
      m_RootMotionSkeletonPose: { data: readSkeletonPose(reader) },
      m_RootMotionSkeletonIndexArray: readInts(reader, "m_RootMotionSkeletonIndexArray")
    };
  }
  function readSkeleton(reader) {
    return {
      m_Node: readArray$4(reader, OWNER$1, "m_Node", (r) => ({
        m_ParentId: r.readInt32(),
        m_AxesId: r.readInt32()
      })),
      m_ID: readUInts(reader, "m_ID"),
      m_AxesArray: readArray$4(reader, OWNER$1, "m_AxesArray", (r) => ({
        m_PreQ: readFloat4(r),
        m_PostQ: readFloat4(r),
        m_Sgn: readFloat3(r),
        m_Limit: { m_Min: readFloat3(r), m_Max: readFloat3(r) },
        m_Length: r.readFloat32(),
        m_Type: r.readUInt32()
      }))
    };
  }
  function readSkeletonPose(reader) {
    return { m_X: readArray$4(reader, OWNER$1, "m_X", readXForm) };
  }
  function readHuman(reader) {
    const human2 = {
      m_RootX: readXForm(reader),
      m_Skeleton: { data: readSkeleton(reader) },
      m_SkeletonPose: { data: readSkeletonPose(reader) },
      m_LeftHand: { data: { m_HandBoneIndex: readInts(reader, "m_HandBoneIndex") } },
      m_RightHand: { data: { m_HandBoneIndex: readInts(reader, "m_HandBoneIndex") } },
      m_HumanBoneIndex: readInts(reader, "m_HumanBoneIndex"),
      m_HumanBoneMass: readFloats(reader, OWNER$1, "m_HumanBoneMass"),
      m_Scale: reader.readFloat32(),
      m_ArmTwist: reader.readFloat32(),
      m_ForeArmTwist: reader.readFloat32(),
      m_UpperLegTwist: reader.readFloat32(),
      m_LegTwist: reader.readFloat32(),
      m_ArmStretch: reader.readFloat32(),
      m_LegStretch: reader.readFloat32(),
      m_FeetSpacing: reader.readFloat32(),
      m_HasLeftHand: readBool$1(reader),
      m_HasRightHand: readBool$1(reader),
      m_HasTDoF: readBool$1(reader)
    };
    reader.align();
    return human2;
  }
  function readHumanDescription(reader) {
    const m_Human = readArray$4(reader, OWNER$1, "m_Human", (r) => {
      const bone = {
        m_BoneName: readStringField(r, OWNER$1, "m_BoneName"),
        m_HumanName: readStringField(r, OWNER$1, "m_HumanName"),
        m_Limit: {
          m_Min: readFloat3(r),
          m_Max: readFloat3(r),
          m_Value: readFloat3(r),
          m_Length: r.readFloat32(),
          m_Modified: readBool$1(r)
        }
      };
      r.align();
      return bone;
    });
    const m_Skeleton = readArray$4(reader, OWNER$1, "m_Skeleton", (r) => ({
      m_Name: readStringField(r, OWNER$1, "m_Name"),
      m_ParentName: readStringField(r, OWNER$1, "m_ParentName"),
      m_Position: readFloat3(r),
      m_Rotation: readFloat4(r),
      m_Scale: readFloat3(r)
    }));
    const description = {
      m_Human,
      m_Skeleton,
      m_ArmTwist: reader.readFloat32(),
      m_ForeArmTwist: reader.readFloat32(),
      m_UpperLegTwist: reader.readFloat32(),
      m_LegTwist: reader.readFloat32(),
      m_ArmStretch: reader.readFloat32(),
      m_LegStretch: reader.readFloat32(),
      m_FeetSpacing: reader.readFloat32(),
      m_GlobalScale: reader.readFloat32(),
      m_RootMotionBoneName: readStringField(reader, OWNER$1, "m_RootMotionBoneName"),
      m_HasTranslationDoF: readBool$1(reader),
      m_HasExtraRoot: readBool$1(reader),
      m_SkeletonHasParents: readBool$1(reader)
    };
    reader.align();
    return description;
  }
  function readInts(reader, what) {
    return readInts$1(reader, OWNER$1, what);
  }
  function readUInts(reader, what) {
    return readUInts$1(reader, OWNER$1, what);
  }
  function readAnimatorController(reader) {
    const version = animationLayoutVersion(reader, "AnimatorController");
    const out = readNamedObject(reader);
    assumingLayout(reader, OWNER, () => {
      if (atLeast(version, 6e3, 4)) {
        out.m_EvaluateTransitionsOnStart = readBool$1(reader);
        reader.align();
      }
      out.m_ControllerSize = reader.readUInt32();
      out.m_Controller = readControllerConstant(reader, version);
      out.m_TOS = readTOS(reader, OWNER);
      out.m_AnimationClips = readArray$4(reader, OWNER, "m_AnimationClips", readPPtr);
      out.m_StateMachineBehaviourVectorDescription = {
        m_StateMachineBehaviourRanges: readArray$4(reader, OWNER, "m_StateMachineBehaviourRanges", (r) => [
          { m_StateID: r.readUInt32(), m_LayerIndex: r.readInt32() },
          { m_StartIndex: r.readUInt32(), m_Count: r.readUInt32() }
        ]),
        m_StateMachineBehaviourIndices: readUInts$1(reader, OWNER, "m_StateMachineBehaviourIndices")
      };
      out.m_StateMachineBehaviours = readArray$4(reader, OWNER, "m_StateMachineBehaviours", readPPtr);
      out.m_MultiThreadedStateMachine = readBool$1(reader);
      reader.align();
      endOfObject(reader, OWNER);
    });
    return out;
  }
  var OWNER = "AnimatorController";
  function readOffsetPtrs(reader, what, element) {
    return readArray$4(reader, OWNER, what, (r) => ({ data: element(r) }));
  }
  function readControllerConstant(reader, version) {
    return {
      m_LayerArray: readOffsetPtrs(reader, "m_LayerArray", readLayerConstant),
      m_StateMachineArray: readOffsetPtrs(reader, "m_StateMachineArray", (r) => readStateMachineConstant(r, version)),
      m_Values: { data: readValueArrayConstant(reader, OWNER) },
      m_DefaultValues: { data: readValueArray(reader, version) }
    };
  }
  function readLayerConstant(reader) {
    const layer = {
      m_StateMachineIndex: reader.readUInt32(),
      m_StateMachineSynchronizedLayerIndex: reader.readUInt32(),
      m_BodyMask: {
        word0: reader.readUInt32(),
        word1: reader.readUInt32(),
        word2: reader.readUInt32()
      },
      m_SkeletonMask: {
        data: {
          m_Data: readArray$4(reader, OWNER, "m_SkeletonMask", (r) => ({
            m_PathHash: r.readUInt32(),
            m_Weight: r.readFloat32()
          }))
        }
      },
      m_Binding: reader.readUInt32(),
      "(int&)m_LayerBlendingMode": reader.readInt32(),
      m_DefaultWeight: reader.readFloat32(),
      m_IKPass: readBool$1(reader),
      m_SyncedLayerAffectsTiming: readBool$1(reader)
    };
    reader.align();
    return layer;
  }
  function readConditions(reader) {
    return readOffsetPtrs(reader, "m_ConditionConstantArray", (r) => ({
      m_ConditionMode: r.readUInt32(),
      m_EventID: r.readUInt32(),
      m_EventThreshold: r.readFloat32(),
      m_ExitTime: r.readFloat32()
    }));
  }
  function readTransitionConstant(reader) {
    const m_ConditionConstantArray = readConditions(reader);
    const m_DestinationState = reader.readUInt32();
    const m_FullPathID = reader.readUInt32();
    const m_ID = reader.readUInt32();
    const m_UserID = reader.readUInt32();
    const m_TransitionDuration = reader.readFloat32();
    const m_TransitionOffset = reader.readFloat32();
    const m_ExitTime = reader.readFloat32();
    const m_HasExitTime = readBool$1(reader);
    const m_HasFixedDuration = readBool$1(reader);
    reader.align();
    const m_InterruptionSource = reader.readInt32();
    const m_OrderedInterruption = readBool$1(reader);
    const m_CanTransitionToSelf = readBool$1(reader);
    reader.align();
    return {
      m_ConditionConstantArray,
      m_DestinationState,
      m_FullPathID,
      m_ID,
      m_UserID,
      m_TransitionDuration,
      m_TransitionOffset,
      m_ExitTime,
      m_HasExitTime,
      m_HasFixedDuration,
      m_InterruptionSource,
      m_OrderedInterruption,
      m_CanTransitionToSelf
    };
  }
  function readBlendTreeNodeConstant(reader) {
    const m_BlendType = reader.readUInt32();
    const m_BlendEventID = reader.readUInt32();
    const m_BlendEventYID = reader.readUInt32();
    const m_ChildIndices = readUInts$1(reader, OWNER, "m_ChildIndices");
    const m_Blend1dData = {
      data: { m_ChildThresholdArray: readFloats(reader, OWNER, "m_ChildThresholdArray") }
    };
    const m_Blend2dData = {
      data: {
        m_ChildPositionArray: readArray$4(reader, OWNER, "m_ChildPositionArray", readVector2$2),
        m_ChildMagnitudeArray: readFloats(reader, OWNER, "m_ChildMagnitudeArray"),
        m_ChildPairVectorArray: readArray$4(reader, OWNER, "m_ChildPairVectorArray", readVector2$2),
        m_ChildPairAvgMagInvArray: readFloats(reader, OWNER, "m_ChildPairAvgMagInvArray"),
        m_ChildNeighborListArray: readArray$4(reader, OWNER, "m_ChildNeighborListArray", (r) => ({
          m_NeighborArray: readUInts$1(r, OWNER, "m_NeighborArray")
        }))
      }
    };
    const m_ChildBlendEventIDArray = readUInts$1(reader, OWNER, "m_ChildBlendEventIDArray");
    const m_NormalizedBlendValues = readBool$1(reader);
    reader.align();
    const node = {
      m_BlendType,
      m_BlendEventID,
      m_BlendEventYID,
      m_ChildIndices,
      m_Blend1dData,
      m_Blend2dData,
      m_BlendDirectData: { data: { m_ChildBlendEventIDArray, m_NormalizedBlendValues } },
      m_ClipID: reader.readUInt32(),
      m_Duration: reader.readFloat32(),
      m_CycleOffset: reader.readFloat32(),
      m_Mirror: readBool$1(reader)
    };
    reader.align();
    return node;
  }
  function readStateConstant(reader) {
    const state = {
      m_TransitionConstantArray: readOffsetPtrs(reader, "m_TransitionConstantArray", readTransitionConstant),
      m_BlendTreeConstantIndexArray: readInts$1(reader, OWNER, "m_BlendTreeConstantIndexArray"),
      m_BlendTreeConstantArray: readOffsetPtrs(reader, "m_BlendTreeConstantArray", (r) => ({
        m_NodeArray: readOffsetPtrs(r, "m_NodeArray", readBlendTreeNodeConstant)
      })),
      m_NameID: reader.readUInt32(),
      m_PathID: reader.readUInt32(),
      m_FullPathID: reader.readUInt32(),
      m_TagID: reader.readUInt32(),
      m_SpeedParamID: reader.readUInt32(),
      m_MirrorParamID: reader.readUInt32(),
      m_CycleOffsetParamID: reader.readUInt32(),
      m_TimeParamID: reader.readUInt32(),
      m_Speed: reader.readFloat32(),
      m_CycleOffset: reader.readFloat32(),
      m_IKOnFeet: readBool$1(reader),
      m_WriteDefaultValues: readBool$1(reader),
      m_Loop: readBool$1(reader),
      m_Mirror: readBool$1(reader)
    };
    reader.align();
    return state;
  }
  function readSelectorStateConstant(reader) {
    const state = {
      m_TransitionConstantArray: readOffsetPtrs(reader, "m_TransitionConstantArray", (r) => ({
        m_Destination: r.readUInt32(),
        m_ConditionConstantArray: readConditions(r)
      })),
      m_FullPathID: reader.readUInt32(),
      m_IsEntry: readBool$1(reader)
    };
    reader.align();
    return state;
  }
  function readStateMachineConstant(reader, version) {
    const machine = {
      m_StateConstantArray: readOffsetPtrs(reader, "m_StateConstantArray", readStateConstant),
      m_AnyStateTransitionConstantArray: readOffsetPtrs(reader, "m_AnyStateTransitionConstantArray", readTransitionConstant),
      m_SelectorStateConstantArray: readOffsetPtrs(reader, "m_SelectorStateConstantArray", readSelectorStateConstant),
      m_DefaultState: reader.readUInt32(),
      m_SynchronizedLayerCount: reader.readUInt32()
    };
    if (atLeast(version, 6e3, 4)) {
      machine.m_EvaluateTransitionsOnStart = readBool$1(reader);
      reader.align();
    }
    return machine;
  }
  function readValueArray(reader, version) {
    const values = {
      m_PositionValues: readArray$4(reader, OWNER, "m_PositionValues", readFloat3),
      m_QuaternionValues: readArray$4(reader, OWNER, "m_QuaternionValues", readFloat4),
      m_ScaleValues: readArray$4(reader, OWNER, "m_ScaleValues", readFloat3),
      m_FloatValues: readFloats(reader, OWNER, "m_FloatValues"),
      m_IntValues: readInts$1(reader, OWNER, "m_IntValues"),
      m_BoolValues: readArray$4(reader, OWNER, "m_BoolValues", readBool$1)
    };
    reader.align();
    if (atLeast(version, 6e3, 2)) {
      values.m_EntityIdValues = atLeast(version, 6e3, 5) ? readArray$4(reader, OWNER, "m_EntityIdValues", (r) => r.readUInt64()) : readInts$1(reader, OWNER, "m_EntityIdValues");
    }
    return values;
  }
  function readVector2$2(reader) {
    return { x: reader.readFloat32(), y: reader.readFloat32() };
  }
  function readAnimatorOverrideController(reader) {
    animationLayoutVersion(reader, "AnimatorOverrideController");
    const out = readNamedObject(reader);
    assumingLayout(reader, "AnimatorOverrideController", () => {
      out.m_Controller = readPPtr(reader);
      out.m_Clips = readArray$4(reader, "AnimatorOverrideController", "m_Clips", (r) => ({
        m_OriginalClip: readPPtr(r),
        m_OverrideClip: readPPtr(r)
      }));
      endOfObject(reader, "AnimatorOverrideController");
    });
    return out;
  }
  function readAssetBundle(reader) {
    const { version } = reader;
    const unknown = version.every((part) => part === 0);
    if (unknown && reader.format < SerializedFileFormatVersion.RefactoredClassId) {
      throw refuse$2(reader, "before format 16 the bytes do not decide an AssetBundle's layout");
    }
    if (!unknown && !atLeast(version, 3, 4)) {
      throw refuse$2(reader, "no known AssetBundle layout before 3.4");
    }
    const out = readNamedObject(reader);
    out.m_PreloadTable = readArray$2(reader, "m_PreloadTable", readPPtr);
    out.m_Container = readArray$2(reader, "m_Container", (r) => [
      readStringField(r, "AssetBundle", "m_Container path"),
      readAssetInfo(r)
    ]);
    out.m_MainAsset = readAssetInfo(reader);
    if (unknown)
      readUnversionedTail(reader, out);
    else
      readTail$1(reader, version, out);
    if (reader.remaining !== 0) {
      throw new CorruptError(`AssetBundle ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function readTail$1(reader, version, out) {
    if (!atLeast(version, 5, 0)) {
      out.m_ScriptCompatibility = readArray$2(reader, "m_ScriptCompatibility", (r) => ({
        className: readStringField(r, "AssetBundle", "m_ScriptCompatibility className"),
        nameSpace: readStringField(r, "AssetBundle", "m_ScriptCompatibility nameSpace"),
        assemblyName: readStringField(r, "AssetBundle", "m_ScriptCompatibility assemblyName"),
        hash: r.readUInt32()
      }));
      if (atLeast(version, 3, 5)) {
        out.m_ClassCompatibility = readArray$2(reader, "m_ClassCompatibility", readClassVersion);
      }
      if (atLeast(version, 4, 2))
        out.m_RuntimeCompatibility = reader.readUInt32();
      return;
    }
    if (atLeast(version, 5, 4) && !atLeast(version, 5, 5)) {
      out.m_ClassVersionMap = readArray$2(reader, "m_ClassVersionMap", readIntPair);
    }
    readV5Fields(reader, out);
    if (atLeast(version, 2017, 3))
      readV2017_3Fields(reader, out);
    else if (atLeast(version, 2017, 1))
      out.m_PathFlags = reader.readInt32();
  }
  function readUnversionedTail(reader, out) {
    readV5Fields(reader, out);
    const left = reader.remaining;
    if (left === 0)
      return;
    if (left === 4) {
      out.m_PathFlags = reader.readInt32();
      return;
    }
    if (left >= 12) {
      try {
        readV2017_3Fields(reader, out);
        if (reader.remaining === 0)
          return;
      } catch (error) {
        if (!(error instanceof CorruptError))
          throw error;
      }
    }
    throw refuse$2(reader, `the ${left} bytes after m_IsStreamedSceneAssetBundle fit none of the layouts of format 16 and later (5.5, 2017.1, 2017.3)`);
  }
  function readV5Fields(reader, out) {
    out.m_RuntimeCompatibility = reader.readUInt32();
    out.m_AssetBundleName = readStringField(reader, "AssetBundle", "m_AssetBundleName");
    out.m_Dependencies = readArray$2(reader, "m_Dependencies", (r) => readStringField(r, "AssetBundle", "m_Dependencies name"));
    out.m_IsStreamedSceneAssetBundle = reader.readUInt8() !== 0;
    reader.align();
  }
  function readV2017_3Fields(reader, out) {
    out.m_ExplicitDataLayout = reader.readInt32();
    out.m_PathFlags = reader.readInt32();
    out.m_SceneHashes = readArray$2(reader, "m_SceneHashes", (r) => [
      readStringField(r, "AssetBundle", "m_SceneHashes path"),
      readStringField(r, "AssetBundle", "m_SceneHashes hash")
    ]);
  }
  function refuse$2(reader, why) {
    const hint = `object ${reader.pathId}: ${why}`;
    return new UnsupportedError("Unity version", reader.unityVersion, hint);
  }
  function readAssetInfo(reader) {
    return {
      preloadIndex: reader.readInt32(),
      preloadSize: reader.readInt32(),
      asset: readPPtr(reader)
    };
  }
  function readArray$2(reader, what, element) {
    const count2 = readCount(reader, `AssetBundle ${reader.pathId} ${what}`);
    const out = [];
    for (let i2 = 0; i2 < count2; i2++)
      out.push(element(reader));
    return out;
  }
  function readClassVersion(reader) {
    return [reader.readInt32(), reader.readUInt32()];
  }
  function readIntPair(reader) {
    return [reader.readInt32(), reader.readInt32()];
  }
  var UNITY_2019 = [2019, 4, 0, 0];
  function readMaterial(reader) {
    const version = layoutVersion(reader);
    if (reader.platform === BuildTarget.NoTarget && atLeast(version, 2022, 1)) {
      throw new UnsupportedError("build target", "NoTarget", `object ${reader.pathId}: an editor file's Material holds editor-only fields from 2022.1`);
    }
    const out = readNamedObject(reader);
    out.m_Shader = readPPtr(reader);
    if (reader.version.every((part) => part === 0)) {
      try {
        readFields$1(reader, version, out);
      } catch (error) {
        if (!(error instanceof CorruptError))
          throw error;
        throw refuse$1(reader, `the object does not fit 2019's Material layout, the only one formats 18 to 21 allow (${error.message})`);
      }
    } else {
      readFields$1(reader, version, out);
    }
    return out;
  }
  function readFields$1(reader, version, out) {
    if (atLeast(version, 2021, 2, 18)) {
      out.m_ValidKeywords = readStrings(reader, "m_ValidKeywords");
      out.m_InvalidKeywords = readStrings(reader, "m_InvalidKeywords");
    } else if (atLeast(version, 5, 0)) {
      out.m_ShaderKeywords = readStringField(reader, "Material", "m_ShaderKeywords");
    } else if (atLeast(version, 4, 1)) {
      out.m_ShaderKeywords = readStrings(reader, "m_ShaderKeywords");
    }
    if (atLeast(version, 5, 0))
      out.m_LightmapFlags = reader.readUInt32();
    if (atLeast(version, 5, 6)) {
      out.m_EnableInstancingVariants = reader.readUInt8() !== 0;
      if (atLeast(version, 5, 6, 2))
        out.m_DoubleSidedGI = reader.readUInt8() !== 0;
      reader.align();
    }
    if (atLeast(version, 4, 3))
      out.m_CustomRenderQueue = reader.readInt32();
    if (atLeast(version, 5, 1)) {
      out.stringTagMap = readArray$1(reader, "stringTagMap", (r) => [
        readStringField(r, "Material", "stringTagMap tag"),
        readStringField(r, "Material", "stringTagMap value")
      ]);
    }
    if (atLeast(version, 5, 6)) {
      out.disabledShaderPasses = readStrings(reader, "disabledShaderPasses");
    }
    out.m_SavedProperties = readPropertySheet(reader, version);
    if (atLeast(version, 2020, 1)) {
      out.m_BuildTextureStacks = readArray$1(reader, "m_BuildTextureStacks", (r) => ({
        groupName: readStringField(r, "Material", "m_BuildTextureStacks groupName"),
        itemName: readStringField(r, "Material", "m_BuildTextureStacks itemName")
      }));
    }
    if (reader.remaining !== 0) {
      throw new CorruptError(`Material ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
  }
  function layoutVersion(reader) {
    const { version, format } = reader;
    if (version.every((part) => part === 0)) {
      if (format >= SerializedFileFormatVersion.RefactorShareableTypeTreeData && format <= SerializedFileFormatVersion.StoresTypeDependencies) {
        return UNITY_2019;
      }
      throw refuse$1(reader, `a Material's layout depends on the Unity version, which this format ${format} file does not record, and its bytes cannot decide it`);
    }
    if (!atLeast(version, 3, 4))
      throw refuse$1(reader, "no known Material layout before Unity 3.4");
    return version;
  }
  function readPropertySheet(reader, version) {
    const out = {};
    out.m_TexEnvs = readArray$1(reader, "m_TexEnvs", (r) => [
      readName$1(r, "m_TexEnvs"),
      { m_Texture: readPPtr(r), m_Scale: readVector2$1(r), m_Offset: readVector2$1(r) }
    ]);
    if (atLeast(version, 2021, 1)) {
      out.m_Ints = readArray$1(reader, "m_Ints", (r) => [
        readName$1(r, "m_Ints"),
        r.readInt32()
      ]);
    }
    out.m_Floats = readArray$1(reader, "m_Floats", (r) => [
      readName$1(r, "m_Floats"),
      r.readFloat32()
    ]);
    out.m_Colors = readArray$1(reader, "m_Colors", (r) => [
      readName$1(r, "m_Colors"),
      { r: r.readFloat32(), g: r.readFloat32(), b: r.readFloat32(), a: r.readFloat32() }
    ]);
    return out;
  }
  function readName$1(reader, what) {
    return readStringField(reader, "Material", `${what} name`);
  }
  function readVector2$1(reader) {
    return { x: reader.readFloat32(), y: reader.readFloat32() };
  }
  function readStrings(reader, what) {
    return readArray$1(reader, what, (r) => readStringField(r, "Material", `${what} element`));
  }
  function readArray$1(reader, what, element) {
    const count2 = readCount(reader, `Material ${reader.pathId} ${what}`);
    const out = [];
    for (let i2 = 0; i2 < count2; i2++)
      out.push(element(reader));
    return out;
  }
  function refuse$1(reader, why) {
    const hint = `object ${reader.pathId}: ${why}`;
    return new UnsupportedError("Unity version", reader.unityVersion, hint);
  }
  function readMeshFilter(reader) {
    animationLayoutVersion(reader, "MeshFilter");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "MeshFilter", () => {
      out.m_GameObject = readPPtr(reader);
      out.m_Mesh = readPPtr(reader);
      endOfObject(reader, "MeshFilter");
    });
    return out;
  }
  function readMeshRenderer(reader) {
    const version = animationLayoutVersion(reader, "MeshRenderer");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "MeshRenderer", () => {
      readRendererFields(reader, version, out, "MeshRenderer");
      out.m_AdditionalVertexStreams = readPPtr(reader);
      if (atLeast(version, 2020, 1))
        out.m_EnlightenVertexStream = readPPtr(reader);
      endOfObject(reader, "MeshRenderer");
    });
    return out;
  }
  function readSkinnedMeshRenderer(reader) {
    const owner = "SkinnedMeshRenderer";
    const version = animationLayoutVersion(reader, owner);
    const out = readEditorExtension(reader);
    assumingLayout(reader, owner, () => {
      readRendererFields(reader, version, out, owner);
      out.m_Quality = reader.readInt32();
      out.m_UpdateWhenOffscreen = readBool$1(reader);
      out.m_SkinnedMotionVectors = readBool$1(reader);
      reader.align();
      out.m_Mesh = readPPtr(reader);
      out.m_Bones = readArray$4(reader, owner, "m_Bones", readPPtr);
      out.m_BlendShapeWeights = readFloats(reader, owner, "m_BlendShapeWeights");
      out.m_RootBone = readPPtr(reader);
      out.m_AABB = { m_Center: readFloat3(reader), m_Extent: readFloat3(reader) };
      out.m_DirtyAABB = readBool$1(reader);
      reader.align();
      endOfObject(reader, owner);
    });
    return out;
  }
  function readRendererFields(reader, version, out, owner) {
    out.m_GameObject = readPPtr(reader);
    out.m_Enabled = readBool$1(reader);
    out.m_CastShadows = reader.readUInt8();
    out.m_ReceiveShadows = reader.readUInt8();
    out.m_DynamicOccludee = reader.readUInt8();
    if (atLeast(version, 2021, 1))
      out.m_StaticShadowCaster = reader.readUInt8();
    out.m_MotionVectors = reader.readUInt8();
    out.m_LightProbeUsage = reader.readUInt8();
    out.m_ReflectionProbeUsage = reader.readUInt8();
    if (atLeast(version, 2019, 3))
      out.m_RayTracingMode = reader.readUInt8();
    if (atLeast(version, 2020, 1))
      out.m_RayTraceProcedural = reader.readUInt8();
    if (atLeast(version, 2023, 2)) {
      out.m_RayTracingAccelStructBuildFlagsOverride = reader.readUInt8();
      out.m_RayTracingAccelStructBuildFlags = reader.readUInt8();
    }
    if (atLeast(version, 2023, 3))
      out.m_SmallMeshCulling = reader.readUInt8();
    reader.align();
    if (atLeast(version, 6e3, 2)) {
      out.m_ForceMeshLod = reader.readInt16();
      reader.align();
      out.m_MeshLodSelectionBias = reader.readFloat32();
    }
    out.m_RenderingLayerMask = reader.readUInt32();
    out.m_RendererPriority = reader.readInt32();
    out.m_LightmapIndex = reader.readUInt16();
    out.m_LightmapIndexDynamic = reader.readUInt16();
    out.m_LightmapTilingOffset = readVector4(reader);
    out.m_LightmapTilingOffsetDynamic = readVector4(reader);
    out.m_Materials = readArray$4(reader, owner, "m_Materials", readPPtr);
    out.m_StaticBatchInfo = {
      firstSubMesh: reader.readUInt16(),
      subMeshCount: reader.readUInt16()
    };
    out.m_StaticBatchRoot = readPPtr(reader);
    out.m_ProbeAnchor = readPPtr(reader);
    out.m_LightProbeVolumeOverride = readPPtr(reader);
    out.m_SortingLayerID = reader.readInt32();
    out.m_SortingLayer = reader.readInt16();
    out.m_SortingOrder = reader.readInt16();
    if (atLeast(version, 6e3, 3))
      out.m_MaskInteraction = reader.readInt32();
  }
  function readSpriteAtlas(reader) {
    const version = layoutVersion$2(reader, "SpriteAtlas", 2017, 1);
    const out = readNamedObject(reader);
    assumingLayout(reader, "SpriteAtlas", () => readAtlasFields(reader, version, out));
    return out;
  }
  function readAtlasFields(reader, version, out) {
    if (!atLeast(version, 6e3, 6)) {
      out.m_PackedSprites = readArray$4(reader, "SpriteAtlas", "m_PackedSprites", readPPtr);
      out.m_PackedSpriteNamesToIndex = readArray$4(reader, "SpriteAtlas", "m_PackedSpriteNamesToIndex", (r) => readStringField(r, "SpriteAtlas", "m_PackedSpriteNamesToIndex name"));
    }
    out.m_RenderDataMap = readArray$4(reader, "SpriteAtlas", "m_RenderDataMap", (r) => [
      [readGUID(r), r.readInt64()],
      readSpriteAtlasData(r, version)
    ]);
    out.m_Tag = readStringField(reader, "SpriteAtlas", "m_Tag");
    out.m_IsVariant = reader.readUInt8() !== 0;
    reader.align();
    if (atLeast(version, 6e3, 5))
      out.m_Guid = readGUID(reader);
    endOfObject(reader, "SpriteAtlas");
  }
  function readSpriteAtlasData(reader, version) {
    const out = {
      texture: readPPtr(reader),
      alphaTexture: readPPtr(reader),
      textureRect: readRectf$1(reader),
      textureRectOffset: readVector2$3(reader)
    };
    if (atLeast(version, 2017, 1, 2) || isPatchFrom(reader, 2017, 1, 1, 1)) {
      out.atlasRectOffset = readVector2$3(reader);
    }
    out.uvTransform = readVector4(reader);
    out.downscaleMultiplier = reader.readFloat32();
    out.settingsRaw = reader.readUInt32();
    if (atLeast(version, 2020, 2)) {
      out.secondaryTextures = readSecondaryTextures(reader, "SpriteAtlas");
      reader.align();
    }
    if (atLeast(version, 6e3, 6))
      out["*spriteInstanceData"] = readInstanceData(reader, version);
    return out;
  }
  function readInstanceData(reader, version) {
    const owner = "SpriteAtlas";
    const out = {
      spriteName: readStringField(reader, owner, "spriteName"),
      rect: readRectf$1(reader),
      border: readVector4(reader),
      pivot: readVector2$3(reader),
      pixelsToUnits: reader.readFloat32(),
      m_IndexFormat: reader.readInt32(),
      m_SubMeshes: readArray$4(reader, owner, "m_SubMeshes", (r) => readSubMesh(r, version))
    };
    const indexBytes = readCount(reader, `${owner} ${reader.pathId} m_IndexBuffer byte`);
    out.m_IndexBuffer = reader.readBytes(indexBytes);
    reader.align();
    out.m_VertexData = readVertexData(reader, version, owner);
    out.m_Bindpose = readArray$4(reader, owner, "m_Bindpose", readMatrix$1);
    out.m_BlendShapes = readBlendShapeData(reader, version, owner);
    out.spriteBones = readArray$4(reader, owner, "spriteBones", (r) => readBone(r, version, owner, "spriteBones"));
    out.physicsShape = readArray$4(reader, owner, "physicsShape", (r) => readArray$4(r, owner, "physicsShape outline", readVector2$3));
    return out;
  }
  function readTextAsset(reader) {
    const { version } = reader;
    const stripped = version.every((part) => part === 0);
    if (stripped ? reader.format < 7 : !atLeast(version, 3, 4)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: no known TextAsset layout before Unity 3.4`);
    }
    const base = readNamedObject(reader);
    const scriptBytes = readCount(reader, `TextAsset ${reader.pathId} m_Script byte`);
    const m_Script = reader.readBytes(scriptBytes);
    reader.align();
    const out = { ...base, m_Script };
    const hasPathName = stripped ? reader.remaining > 0 : !atLeast(version, 2017, 1);
    if (hasPathName)
      out.m_PathName = readStringField(reader, "TextAsset", "m_PathName");
    if (reader.remaining !== 0) {
      throw new CorruptError(`TextAsset ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function textAssetString(textAsset) {
    const bytes = textAsset.m_Script;
    return new BinaryReader(bytes).readString(bytes.length);
  }
  function readTransform(reader) {
    animationLayoutVersion(reader, "Transform");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "Transform", () => {
      readTransformFields(reader, "Transform", out);
      endOfObject(reader, "Transform");
    });
    return out;
  }
  function readTransformFields(reader, owner, out) {
    out.m_GameObject = readPPtr(reader);
    out.m_LocalRotation = readFloat4(reader);
    out.m_LocalPosition = readFloat3(reader);
    out.m_LocalScale = readFloat3(reader);
    out.m_Children = readArray$4(reader, owner, "m_Children", readPPtr);
    out.m_Father = readPPtr(reader);
  }
  function readRectTransform(reader) {
    animationLayoutVersion(reader, "RectTransform");
    const out = readEditorExtension(reader);
    assumingLayout(reader, "RectTransform", () => {
      readTransformFields(reader, "RectTransform", out);
      out.m_AnchorMin = readVector2(reader);
      out.m_AnchorMax = readVector2(reader);
      out.m_AnchoredPosition = readVector2(reader);
      out.m_SizeDelta = readVector2(reader);
      out.m_Pivot = readVector2(reader);
      endOfObject(reader, "RectTransform");
    });
    return out;
  }
  function readVector2(reader) {
    return { x: reader.readFloat32(), y: reader.readFloat32() };
  }
  function readFont(reader) {
    const { version } = reader;
    const stripped = version.every((part) => part === 0);
    if (stripped && reader.format < SerializedFileFormatVersion.RefactoredClassId) {
      throw refuse(reader, "below format 16 a Font's layout depends on the Unity version");
    }
    if (!stripped && !atLeast(version, 3, 4)) {
      throw refuse(reader, "no known Font layout before Unity 3.4");
    }
    const base = readNamedObject(reader);
    if (stripped)
      return readUnversioned(reader, base);
    const out = atLeast(version, 5, 5) ? readFields(reader, base) : readOld(reader, base);
    if (atLeast(version, 2018, 1))
      readTail(reader, out, 2);
    else if (atLeast(version, 5, 5))
      readTail(reader, out, reader.remaining === 1 ? 1 : 0);
    checkEnd(reader);
    return out;
  }
  function readUnversioned(reader, base) {
    const v2019 = reader.format >= SerializedFileFormatVersion.RefactorShareableTypeTreeData;
    let out;
    try {
      out = readFields(reader, base);
    } catch (error) {
      if (!(error instanceof CorruptError))
        throw error;
      throw refuse(reader, `the object does not fit the Font layout of format ${reader.format}, which every layout from 5.5 on shares up to m_FontRenderingMode (${error.message})`);
    }
    const left = reader.remaining;
    if (v2019 ? left !== 2 : left > 2) {
      const layouts = v2019 ? "2018.1's, the only one format 18 and later allow" : "5.5, 5.6.5, 2018.1";
      throw refuse(reader, `the ${left} bytes after m_FontRenderingMode fit none of the layouts of format ${reader.format} (${layouts})`);
    }
    readTail(reader, out, left);
    return out;
  }
  function checkEnd(reader) {
    if (reader.remaining !== 0) {
      throw new CorruptError(`Font ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
  }
  function readFields(reader, base) {
    const out = { ...base };
    out.m_LineSpacing = reader.readFloat32();
    out.m_DefaultMaterial = readPPtr(reader);
    out.m_FontSize = reader.readFloat32();
    out.m_Texture = readPPtr(reader);
    out.m_AsciiStartOffset = reader.readInt32();
    out.m_Tracking = reader.readFloat32();
    out.m_CharacterSpacing = reader.readInt32();
    out.m_CharacterPadding = reader.readInt32();
    out.m_ConvertCase = reader.readInt32();
    out.m_CharacterRects = readArray(reader, "m_CharacterRects", (r) => readCharacterInfo(r, true, true));
    out.m_KerningValues = readArray(reader, "m_KerningValues", readKerningPair);
    out.m_PixelScale = reader.readFloat32();
    out.m_FontData = readFontData(reader);
    out.m_Ascent = reader.readFloat32();
    out.m_Descent = reader.readFloat32();
    out.m_DefaultStyle = reader.readUInt32();
    out.m_FontNames = readFontNames(reader);
    out.m_FallbackFonts = readArray(reader, "m_FallbackFonts", readPPtr);
    out.m_FontRenderingMode = reader.readInt32();
    return out;
  }
  function readTail(reader, out, count2) {
    if (count2 >= 1)
      out.m_UseLegacyBoundsCalculation = reader.readUInt8() !== 0;
    if (count2 >= 2)
      out.m_ShouldRoundAdvanceValue = reader.readUInt8() !== 0;
  }
  function readOld(reader, base) {
    const { version } = reader;
    const v4 = atLeast(version, 4, 0);
    const v5_3 = atLeast(version, 5, 3);
    const out = { ...base };
    out.m_AsciiStartOffset = reader.readInt32();
    if (!v4) {
      out.m_FontCountX = reader.readInt32();
      out.m_FontCountY = reader.readInt32();
    }
    if (v5_3)
      out.m_Tracking = reader.readFloat32();
    else
      out.m_Kerning = reader.readFloat32();
    out.m_LineSpacing = reader.readFloat32();
    if (v4) {
      out.m_CharacterSpacing = reader.readInt32();
      out.m_CharacterPadding = reader.readInt32();
    } else {
      out.m_PerCharacterKerning = readArray(reader, "m_PerCharacterKerning", (r) => [
        r.readInt32(),
        r.readFloat32()
      ]);
    }
    out.m_ConvertCase = reader.readInt32();
    out.m_DefaultMaterial = readPPtr(reader);
    out.m_CharacterRects = readArray(reader, "m_CharacterRects", (r) => readCharacterInfo(r, v5_3, v4));
    out.m_Texture = readPPtr(reader);
    out.m_KerningValues = readArray(reader, "m_KerningValues", readKerningPair);
    if (v4) {
      out.m_PixelScale = reader.readFloat32();
    } else {
      out.m_GridFont = reader.readUInt8() !== 0;
      reader.align();
    }
    out.m_FontData = readFontData(reader);
    out.m_FontSize = reader.readFloat32();
    out.m_Ascent = reader.readFloat32();
    if (atLeast(version, 5, 4))
      out.m_Descent = reader.readFloat32();
    out.m_DefaultStyle = reader.readUInt32();
    out.m_FontNames = readFontNames(reader);
    if (v4) {
      out.m_FallbackFonts = readArray(reader, "m_FallbackFonts", readPPtr);
      out.m_FontRenderingMode = reader.readInt32();
    }
    return out;
  }
  function readCharacterInfo(reader, advance, flipped) {
    const index = reader.readUInt32();
    const uv = readRectf(reader);
    const vert = readRectf(reader);
    const last = reader.readFloat32();
    const out = advance ? { index, uv, vert, advance: last } : { index, uv, vert, width: last };
    if (flipped) {
      out.flipped = reader.readUInt8() !== 0;
      reader.align();
    }
    return out;
  }
  function readRectf(reader) {
    return {
      x: reader.readFloat32(),
      y: reader.readFloat32(),
      width: reader.readFloat32(),
      height: reader.readFloat32()
    };
  }
  function readKerningPair(reader) {
    return [[reader.readUInt16(), reader.readUInt16()], reader.readFloat32()];
  }
  function readFontData(reader) {
    const data = reader.readBytes(readCount(reader, `Font ${reader.pathId} m_FontData byte`));
    reader.align();
    return data;
  }
  function readFontNames(reader) {
    return readArray(reader, "m_FontNames", (r) => readStringField(r, "Font", "m_FontNames entry"));
  }
  function readArray(reader, what, element) {
    const count2 = readCount(reader, `Font ${reader.pathId} ${what}`);
    const out = [];
    for (let i2 = 0; i2 < count2; i2++)
      out.push(element(reader));
    return out;
  }
  function refuse(reader, why) {
    const hint = `object ${reader.pathId}: ${why}`;
    return new UnsupportedError("Unity version", reader.unityVersion, hint);
  }
  function readMovieTexture(reader) {
    const { version } = reader;
    const stripped = version.every((part) => part === 0);
    if (!stripped && !atLeast(version, 3, 4)) {
      throw new UnsupportedError("Unity version", reader.unityVersion, `object ${reader.pathId}: no known MovieTexture layout before Unity 3.4`);
    }
    const out = readTexture$1(reader);
    if (!atLeast(version, 2019, 3)) {
      out.m_Loop = reader.readUInt8() !== 0;
      reader.align();
      out.m_AudioClip = readPPtr(reader);
      out.m_MovieData = reader.readBytes(readCount(reader, `MovieTexture ${reader.pathId} m_MovieData byte`));
      reader.align();
      if (atLeast(version, 3, 5))
        out.m_ColorSpace = reader.readInt32();
    }
    if (reader.remaining !== 0) {
      throw new CorruptError(`MovieTexture ${reader.pathId} ends at ${reader.position} of its ${reader.byteSize} bytes`);
    }
    return out;
  }
  function toAssetBundleFields(data) {
    return defined({
      ...namedObject(data),
      preloadTable: data.m_PreloadTable,
      container: data.m_Container,
      mainAsset: data.m_MainAsset,
      scriptCompatibility: data.m_ScriptCompatibility,
      classCompatibility: data.m_ClassCompatibility,
      classVersionMap: data.m_ClassVersionMap,
      runtimeCompatibility: data.m_RuntimeCompatibility,
      assetBundleName: data.m_AssetBundleName,
      dependencies: data.m_Dependencies,
      isStreamedSceneAssetBundle: data.m_IsStreamedSceneAssetBundle,
      explicitDataLayout: data.m_ExplicitDataLayout,
      pathFlags: data.m_PathFlags,
      sceneHashes: data.m_SceneHashes
    });
  }
  function toTextAssetFields(data) {
    let text;
    const out = {
      ...namedObject(data),
      bytes: data.m_Script,
      get text() {
        text ?? (text = textAssetString(data));
        return text;
      }
    };
    if (data.m_PathName !== void 0)
      out.pathName = data.m_PathName;
    return out;
  }
  var MONO_BEHAVIOUR_HEADER = /* @__PURE__ */ new Set([
    "m_ObjectHideFlags",
    "m_ExtensionPtr",
    "m_PrefabParentObject",
    "m_CorrespondingSourceObject",
    "m_PrefabInternal",
    "m_PrefabInstance",
    "m_PrefabAsset",
    "m_GameObject",
    "m_Enabled",
    "m_EditorHideFlags",
    "m_Script",
    "m_Name",
    "m_EditorClassIdentifier"
  ]);
  function toMonoBehaviourFields(data, reader) {
    const out = defined({
      ...editorExtension(data),
      gameObject: data.m_GameObject,
      enabled: data.m_Enabled !== 0,
      editorHideFlags: data.m_EditorHideFlags,
      script: data.m_Script,
      name: data.m_Name,
      editorClassIdentifier: data.m_EditorClassIdentifier
    });
    if (typeTreeOf(reader)) {
      const entries = Object.entries(data).filter(([key]) => !MONO_BEHAVIOUR_HEADER.has(key));
      out.fields = Object.fromEntries(entries);
    }
    return out;
  }
  function toMonoScriptFields(data) {
    return defined({
      ...namedObject(data),
      executionOrder: data.m_ExecutionOrder,
      propertiesHash: data.m_PropertiesHash,
      className: data.m_ClassName,
      namespace: data.m_Namespace,
      assemblyName: data.m_AssemblyName,
      isEditorScript: data.m_IsEditorScript
    });
  }
  function toMaterialFields(data) {
    const sheet = data.m_SavedProperties;
    return defined({
      ...namedObject(data),
      shader: data.m_Shader,
      shaderKeywords: data.m_ShaderKeywords,
      validKeywords: data.m_ValidKeywords,
      invalidKeywords: data.m_InvalidKeywords,
      lightmapFlags: data.m_LightmapFlags,
      enableInstancingVariants: data.m_EnableInstancingVariants,
      doubleSidedGI: data.m_DoubleSidedGI,
      customRenderQueue: data.m_CustomRenderQueue,
      stringTagMap: data.stringTagMap,
      disabledShaderPasses: data.disabledShaderPasses,
      savedProperties: defined({
        texEnvs: sheet.m_TexEnvs.map(([name, env]) => [
          name,
          { texture: env.m_Texture, scale: env.m_Scale, offset: env.m_Offset }
        ]),
        ints: sheet.m_Ints,
        floats: sheet.m_Floats,
        colors: sheet.m_Colors
      }),
      buildTextureStacks: data.m_BuildTextureStacks
    });
  }
  function toShaderFields(data) {
    return defined({
      ...namedObject(data),
      parsedForm: serializedShader(data.m_ParsedForm),
      platforms: data.platforms,
      offsets: data.offsets,
      compressedLengths: data.compressedLengths,
      decompressedLengths: data.decompressedLengths,
      compressedBlob: data.compressedBlob,
      stageCounts: data.stageCounts,
      dependencies: data.m_Dependencies,
      nonModifiableTextures: data.m_NonModifiableTextures,
      shaderIsBaked: data.m_ShaderIsBaked,
      assetGUID: data.m_AssetGUID,
      assetLocalIdentifierInFile: data.m_AssetLocalIdentifierInFile
    });
  }
  function toTexture2DFields(data) {
    return defined({
      ...texture(data),
      width: data.m_Width,
      height: data.m_Height,
      completeImageSize: data.m_CompleteImageSize,
      mipsStripped: data.m_MipsStripped,
      format: data.m_TextureFormat,
      mipMap: data.m_MipMap,
      mipCount: data.m_MipCount,
      isReadable: data.m_IsReadable,
      isPreProcessed: data.m_IsPreProcessed,
      ignoreMasterTextureLimit: data.m_IgnoreMasterTextureLimit,
      ignoreMipmapLimit: data.m_IgnoreMipmapLimit,
      mipmapLimitGroupName: data.m_MipmapLimitGroupName,
      readAllowed: data.m_ReadAllowed,
      streamingMipmaps: data.m_StreamingMipmaps,
      streamingMipmapsPriority: data.m_StreamingMipmapsPriority,
      imageCount: data.m_ImageCount,
      textureDimension: data.m_TextureDimension,
      textureSettings: textureSettings(data.m_TextureSettings),
      lightmapFormat: data.m_LightmapFormat,
      colorSpace: data.m_ColorSpace,
      platformBlob: data.m_PlatformBlob,
      streamData: data.m_StreamData,
      imageData: data.imageData,
      platform: data.platform
    });
  }
  function toCubemapFields(data) {
    return { ...toTexture2DFields(data), sourceTextures: data.m_SourceTextures };
  }
  function toTexture3DFields(data) {
    return defined({
      ...texture(data),
      colorSpace: data.m_ColorSpace,
      format: data.m_Format,
      width: data.m_Width,
      height: data.m_Height,
      depth: data.m_Depth,
      mipCount: data.m_MipCount,
      dataSize: data.m_DataSize,
      textureSettings: textureSettings(data.m_TextureSettings),
      usageMode: data.m_UsageMode,
      isReadable: data.m_IsReadable,
      streamData: data.m_StreamData,
      imageData: data.imageData,
      platform: data.platform
    });
  }
  function toTexture2DArrayFields(data) {
    return defined({
      ...toTexture3DFields(data),
      mipsStripped: data.m_MipsStripped,
      ignoreMipmapLimit: data.m_IgnoreMipmapLimit,
      mipmapLimitGroupName: data.m_MipmapLimitGroupName
    });
  }
  function toSpriteFields(data) {
    return defined({
      ...namedObject(data),
      rect: data.m_Rect,
      offset: data.m_Offset,
      border: data.m_Border,
      pixelsToUnits: data.m_PixelsToUnits,
      pivot: data.m_Pivot,
      extrude: data.m_Extrude,
      isPolygon: data.m_IsPolygon,
      renderDataKey: data.m_RenderDataKey,
      atlasTags: data.m_AtlasTags,
      spriteAtlas: data.m_SpriteAtlas,
      renderData: spriteRenderData(data.m_RD),
      physicsShape: data.m_PhysicsShape,
      bones: data.m_Bones,
      scriptableObjects: data.m_ScriptableObjects
    });
  }
  function toSpriteAtlasFields(data) {
    return defined({
      ...namedObject(data),
      packedSprites: data.m_PackedSprites,
      packedSpriteNamesToIndex: data.m_PackedSpriteNamesToIndex,
      renderDataMap: data.m_RenderDataMap.map(([key, entry]) => [key, spriteAtlasData(entry)]),
      tag: data.m_Tag,
      isVariant: data.m_IsVariant,
      guid: data.m_Guid
    });
  }
  function toAudioClipFields(data) {
    return defined({
      ...namedObject(data),
      format: data.m_Format,
      type: data.m_Type,
      is3D: data.m_3D,
      useHardware: data.m_UseHardware,
      stream: data.m_Stream,
      size: data.m_Size,
      offset: data.m_Offset,
      loadType: data.m_LoadType,
      channels: data.m_Channels,
      frequency: data.m_Frequency,
      bitsPerSample: data.m_BitsPerSample,
      length: data.m_Length,
      isTrackerFormat: data.m_IsTrackerFormat,
      ambisonic: data.m_Ambisonic,
      subsoundIndex: data.m_SubsoundIndex,
      preloadAudioData: data.m_PreloadAudioData,
      loadInBackground: data.m_LoadInBackground,
      legacy3D: data.m_Legacy3D,
      resource: data.m_Resource && streamedResource(data.m_Resource),
      compressionFormat: data.m_CompressionFormat,
      audioData: data.audioData
    });
  }
  function toVideoClipFields(data) {
    return defined({
      ...namedObject(data),
      originalPath: data.m_OriginalPath,
      proxyWidth: data.m_ProxyWidth,
      proxyHeight: data.m_ProxyHeight,
      width: data.Width,
      height: data.Height,
      pixelAspectRatioNum: data.m_PixelAspecRatioNum,
      pixelAspectRatioDen: data.m_PixelAspecRatioDen,
      frameRate: data.m_FrameRate,
      frameCount: data.m_FrameCount,
      format: data.m_Format,
      audioChannelCount: data.m_AudioChannelCount,
      audioSampleRate: data.m_AudioSampleRate,
      audioLanguage: data.m_AudioLanguage,
      videoShaders: data.m_VideoShaders,
      externalResources: streamedResource(data.m_ExternalResources),
      hasSplitAlpha: data.m_HasSplitAlpha,
      sRGB: data.m_sRGB,
      videoData: data.videoData
    });
  }
  function toFontFields(data) {
    return defined({
      ...namedObject(data),
      asciiStartOffset: data.m_AsciiStartOffset,
      fontCountX: data.m_FontCountX,
      fontCountY: data.m_FontCountY,
      kerning: data.m_Kerning,
      tracking: data.m_Tracking,
      lineSpacing: data.m_LineSpacing,
      perCharacterKerning: data.m_PerCharacterKerning,
      characterSpacing: data.m_CharacterSpacing,
      characterPadding: data.m_CharacterPadding,
      convertCase: data.m_ConvertCase,
      defaultMaterial: data.m_DefaultMaterial,
      characterRects: data.m_CharacterRects,
      texture: data.m_Texture,
      kerningValues: data.m_KerningValues,
      gridFont: data.m_GridFont,
      pixelScale: data.m_PixelScale,
      fontData: data.m_FontData,
      fontSize: data.m_FontSize,
      ascent: data.m_Ascent,
      descent: data.m_Descent,
      defaultStyle: data.m_DefaultStyle,
      fontNames: data.m_FontNames,
      fallbackFonts: data.m_FallbackFonts,
      fontRenderingMode: data.m_FontRenderingMode,
      useLegacyBoundsCalculation: data.m_UseLegacyBoundsCalculation,
      shouldRoundAdvanceValue: data.m_ShouldRoundAdvanceValue
    });
  }
  function toMovieTextureFields(data) {
    return defined({
      ...texture(data),
      loop: data.m_Loop,
      audioClip: data.m_AudioClip,
      movieData: data.m_MovieData,
      colorSpace: data.m_ColorSpace
    });
  }
  function toMeshFields(data) {
    return defined({
      ...namedObject(data),
      subMeshes: data.m_SubMeshes.map(subMesh),
      shapes: data.m_Shapes,
      bindPose: data.m_BindPose,
      boneNameHashes: data.m_BoneNameHashes,
      rootBoneNameHash: data.m_RootBoneNameHash,
      bonesAABB: data.m_BonesAABB.map((box) => ({ min: box.m_Min, max: box.m_Max })),
      variableBoneCountWeights: { data: data.m_VariableBoneCountWeights.m_Data },
      meshCompression: data.m_MeshCompression,
      isReadable: data.m_IsReadable,
      keepVertices: data.m_KeepVertices,
      keepIndices: data.m_KeepIndices,
      indexFormat: data.m_IndexFormat,
      indexBuffer: data.m_IndexBuffer,
      vertexData: vertexData(data.m_VertexData),
      compressedMesh: compressedMesh(data.m_CompressedMesh),
      localAABB: aabb(data.m_LocalAABB),
      meshUsageFlags: data.m_MeshUsageFlags,
      cookingOptions: data.m_CookingOptions,
      preBakeConvexCollisionMesh: data.m_PreBakeConvexCollisionMesh,
      preBakeTriangleCollisionMesh: data.m_PreBakeTriangleCollisionMesh,
      bakedConvexCollisionMesh: data.m_BakedConvexCollisionMesh,
      bakedTriangleCollisionMesh: data.m_BakedTriangleCollisionMesh,
      "meshMetrics[0]": data["m_MeshMetrics[0]"],
      "meshMetrics[1]": data["m_MeshMetrics[1]"],
      streamData: data.m_StreamData,
      meshLodInfo: data.m_MeshLodInfo && meshLodInfo(data.m_MeshLodInfo),
      vertexCount: data.vertexCount,
      vertices: data.vertices,
      normals: data.normals,
      tangents: data.tangents,
      colors: data.colors,
      uv: data.uv,
      skin: data.skin,
      indices: data.indices
    });
  }
  function toAnimatorFields(data) {
    return defined({
      ...editorExtension(data),
      gameObject: data.m_GameObject,
      enabled: data.m_Enabled !== 0,
      avatar: data.m_Avatar,
      controller: data.m_Controller,
      cullingMode: data.m_CullingMode,
      updateMode: data.m_UpdateMode,
      applyRootMotion: data.m_ApplyRootMotion,
      linearVelocityBlending: data.m_LinearVelocityBlending,
      stabilizeFeet: data.m_StabilizeFeet,
      animatePhysics: data.m_AnimatePhysics,
      hasTransformHierarchy: data.m_HasTransformHierarchy,
      allowConstantClipSamplingOptimization: data.m_AllowConstantClipSamplingOptimization,
      // The reader sets exactly one of the two names.
      keepAnimatorStateOnDisable: data.m_KeepAnimatorStateOnDisable ?? data.m_KeepAnimatorControllerStateOnDisable,
      writeDefaultValuesOnDisable: data.m_WriteDefaultValuesOnDisable
    });
  }
  function toAnimationFields(data) {
    return defined({
      ...editorExtension(data),
      gameObject: data.m_GameObject,
      enabled: data.m_Enabled !== 0,
      clip: data.m_Animation,
      clips: data.m_Animations,
      wrapMode: data.m_WrapMode,
      playAutomatically: data.m_PlayAutomatically,
      animatePhysics: data.m_AnimatePhysics,
      updateMode: data.m_UpdateMode,
      cullingType: data.m_CullingType
    });
  }
  function toAnimatorControllerFields(data) {
    return defined({
      ...namedObject(data),
      evaluateTransitionsOnStart: data.m_EvaluateTransitionsOnStart,
      controllerSize: data.m_ControllerSize,
      controller: controllerConstant(data.m_Controller),
      tos: data.m_TOS,
      animationClips: data.m_AnimationClips,
      stateMachineBehaviourVectorDescription: stateMachineBehaviourVectorDescription(data.m_StateMachineBehaviourVectorDescription),
      stateMachineBehaviours: data.m_StateMachineBehaviours,
      multiThreadedStateMachine: data.m_MultiThreadedStateMachine
    });
  }
  function toAnimatorOverrideControllerFields(data) {
    return defined({
      ...namedObject(data),
      controller: data.m_Controller,
      clips: data.m_Clips.map((clip) => ({
        originalClip: clip.m_OriginalClip,
        overrideClip: clip.m_OverrideClip
      }))
    });
  }
  function toAvatarFields(data) {
    return defined({
      ...namedObject(data),
      avatarSize: data.m_AvatarSize,
      avatar: avatarConstant(data.m_Avatar),
      tos: data.m_TOS,
      humanDescription: humanDescription(data.m_HumanDescription)
    });
  }
  function valueConstant(data) {
    return {
      id: data.m_ID,
      type: data.m_Type,
      index: data.m_Index
    };
  }
  function valueArrayConstant(data) {
    return {
      valueArray: data.m_ValueArray.map(valueConstant)
    };
  }
  function skeletonMaskElement(data) {
    return {
      pathHash: data.m_PathHash,
      weight: data.m_Weight
    };
  }
  function skeletonMask(data) {
    return {
      data: data.m_Data.map(skeletonMaskElement)
    };
  }
  function layerConstant(data) {
    return {
      stateMachineIndex: data.m_StateMachineIndex,
      stateMachineSynchronizedLayerIndex: data.m_StateMachineSynchronizedLayerIndex,
      bodyMask: data.m_BodyMask,
      skeletonMask: { data: skeletonMask(data.m_SkeletonMask.data) },
      binding: data.m_Binding,
      layerBlendingMode: data["(int&)m_LayerBlendingMode"],
      defaultWeight: data.m_DefaultWeight,
      ikPass: data.m_IKPass,
      syncedLayerAffectsTiming: data.m_SyncedLayerAffectsTiming
    };
  }
  function conditionConstant(data) {
    return {
      conditionMode: data.m_ConditionMode,
      eventID: data.m_EventID,
      eventThreshold: data.m_EventThreshold,
      exitTime: data.m_ExitTime
    };
  }
  function transitionConstant(data) {
    return {
      conditionConstantArray: data.m_ConditionConstantArray.map((p) => ({
        data: conditionConstant(p.data)
      })),
      destinationState: data.m_DestinationState,
      fullPathID: data.m_FullPathID,
      id: data.m_ID,
      userID: data.m_UserID,
      transitionDuration: data.m_TransitionDuration,
      transitionOffset: data.m_TransitionOffset,
      exitTime: data.m_ExitTime,
      hasExitTime: data.m_HasExitTime,
      hasFixedDuration: data.m_HasFixedDuration,
      interruptionSource: data.m_InterruptionSource,
      orderedInterruption: data.m_OrderedInterruption,
      canTransitionToSelf: data.m_CanTransitionToSelf
    };
  }
  function motionNeighborList(data) {
    return {
      neighborArray: data.m_NeighborArray
    };
  }
  function blend2dDataConstant(data) {
    return {
      childPositionArray: data.m_ChildPositionArray,
      childMagnitudeArray: data.m_ChildMagnitudeArray,
      childPairVectorArray: data.m_ChildPairVectorArray,
      childPairAvgMagInvArray: data.m_ChildPairAvgMagInvArray,
      childNeighborListArray: data.m_ChildNeighborListArray.map(motionNeighborList)
    };
  }
  function blend1dDataConstant(data) {
    return {
      childThresholdArray: data.m_ChildThresholdArray
    };
  }
  function blendDirectDataConstant(data) {
    return {
      childBlendEventIDArray: data.m_ChildBlendEventIDArray,
      normalizedBlendValues: data.m_NormalizedBlendValues
    };
  }
  function blendTreeNodeConstant(data) {
    return {
      blendType: data.m_BlendType,
      blendEventID: data.m_BlendEventID,
      blendEventYID: data.m_BlendEventYID,
      childIndices: data.m_ChildIndices,
      blend1dData: { data: blend1dDataConstant(data.m_Blend1dData.data) },
      blend2dData: { data: blend2dDataConstant(data.m_Blend2dData.data) },
      blendDirectData: { data: blendDirectDataConstant(data.m_BlendDirectData.data) },
      clipID: data.m_ClipID,
      duration: data.m_Duration,
      cycleOffset: data.m_CycleOffset,
      mirror: data.m_Mirror
    };
  }
  function blendTreeConstant(data) {
    return {
      nodeArray: data.m_NodeArray.map((p) => ({ data: blendTreeNodeConstant(p.data) }))
    };
  }
  function stateConstant(data) {
    return {
      transitionConstantArray: data.m_TransitionConstantArray.map((p) => ({
        data: transitionConstant(p.data)
      })),
      blendTreeConstantIndexArray: data.m_BlendTreeConstantIndexArray,
      blendTreeConstantArray: data.m_BlendTreeConstantArray.map((p) => ({
        data: blendTreeConstant(p.data)
      })),
      nameID: data.m_NameID,
      pathID: data.m_PathID,
      fullPathID: data.m_FullPathID,
      tagID: data.m_TagID,
      speedParamID: data.m_SpeedParamID,
      mirrorParamID: data.m_MirrorParamID,
      cycleOffsetParamID: data.m_CycleOffsetParamID,
      timeParamID: data.m_TimeParamID,
      speed: data.m_Speed,
      cycleOffset: data.m_CycleOffset,
      ikOnFeet: data.m_IKOnFeet,
      writeDefaultValues: data.m_WriteDefaultValues,
      loop: data.m_Loop,
      mirror: data.m_Mirror
    };
  }
  function selectorTransitionConstant(data) {
    return {
      destination: data.m_Destination,
      conditionConstantArray: data.m_ConditionConstantArray.map((p) => ({
        data: conditionConstant(p.data)
      }))
    };
  }
  function selectorStateConstant(data) {
    return {
      transitionConstantArray: data.m_TransitionConstantArray.map((p) => ({
        data: selectorTransitionConstant(p.data)
      })),
      fullPathID: data.m_FullPathID,
      isEntry: data.m_IsEntry
    };
  }
  function stateMachineConstant(data) {
    return defined({
      stateConstantArray: data.m_StateConstantArray.map((p) => ({ data: stateConstant(p.data) })),
      anyStateTransitionConstantArray: data.m_AnyStateTransitionConstantArray.map((p) => ({
        data: transitionConstant(p.data)
      })),
      selectorStateConstantArray: data.m_SelectorStateConstantArray.map((p) => ({
        data: selectorStateConstant(p.data)
      })),
      defaultState: data.m_DefaultState,
      synchronizedLayerCount: data.m_SynchronizedLayerCount,
      evaluateTransitionsOnStart: data.m_EvaluateTransitionsOnStart
    });
  }
  function valueArray(data) {
    return defined({
      positionValues: data.m_PositionValues,
      quaternionValues: data.m_QuaternionValues,
      scaleValues: data.m_ScaleValues,
      floatValues: data.m_FloatValues,
      intValues: data.m_IntValues,
      boolValues: data.m_BoolValues,
      entityIdValues: data.m_EntityIdValues
    });
  }
  function controllerConstant(data) {
    return {
      layerArray: data.m_LayerArray.map((p) => ({ data: layerConstant(p.data) })),
      stateMachineArray: data.m_StateMachineArray.map((p) => ({
        data: stateMachineConstant(p.data)
      })),
      values: { data: valueArrayConstant(data.m_Values.data) },
      defaultValues: { data: valueArray(data.m_DefaultValues.data) }
    };
  }
  function stateKey(data) {
    return {
      stateID: data.m_StateID,
      layerIndex: data.m_LayerIndex
    };
  }
  function stateRange(data) {
    return {
      startIndex: data.m_StartIndex,
      count: data.m_Count
    };
  }
  function stateMachineBehaviourVectorDescription(data) {
    return {
      stateMachineBehaviourRanges: data.m_StateMachineBehaviourRanges.map(([key, range]) => [
        stateKey(key),
        stateRange(range)
      ]),
      stateMachineBehaviourIndices: data.m_StateMachineBehaviourIndices
    };
  }
  function skeletonNode(data) {
    return {
      parentId: data.m_ParentId,
      axesId: data.m_AxesId
    };
  }
  function limit(data) {
    return {
      min: data.m_Min,
      max: data.m_Max
    };
  }
  function axes(data) {
    return {
      preQ: data.m_PreQ,
      postQ: data.m_PostQ,
      sgn: data.m_Sgn,
      limit: limit(data.m_Limit),
      length: data.m_Length,
      type: data.m_Type
    };
  }
  function skeleton(data) {
    return {
      node: data.m_Node.map(skeletonNode),
      id: data.m_ID,
      axesArray: data.m_AxesArray.map(axes)
    };
  }
  function skeletonPose(data) {
    return {
      x: data.m_X
    };
  }
  function hand(data) {
    return {
      handBoneIndex: data.m_HandBoneIndex
    };
  }
  function human(data) {
    return {
      rootX: data.m_RootX,
      skeleton: { data: skeleton(data.m_Skeleton.data) },
      skeletonPose: { data: skeletonPose(data.m_SkeletonPose.data) },
      leftHand: { data: hand(data.m_LeftHand.data) },
      rightHand: { data: hand(data.m_RightHand.data) },
      humanBoneIndex: data.m_HumanBoneIndex,
      humanBoneMass: data.m_HumanBoneMass,
      scale: data.m_Scale,
      armTwist: data.m_ArmTwist,
      foreArmTwist: data.m_ForeArmTwist,
      upperLegTwist: data.m_UpperLegTwist,
      legTwist: data.m_LegTwist,
      armStretch: data.m_ArmStretch,
      legStretch: data.m_LegStretch,
      feetSpacing: data.m_FeetSpacing,
      hasLeftHand: data.m_HasLeftHand,
      hasRightHand: data.m_HasRightHand,
      hasTDoF: data.m_HasTDoF
    };
  }
  function avatarConstant(data) {
    return {
      avatarSkeleton: { data: skeleton(data.m_AvatarSkeleton.data) },
      avatarSkeletonPose: { data: skeletonPose(data.m_AvatarSkeletonPose.data) },
      defaultPose: { data: skeletonPose(data.m_DefaultPose.data) },
      skeletonNameIDArray: data.m_SkeletonNameIDArray,
      human: { data: human(data.m_Human.data) },
      humanSkeletonIndexArray: data.m_HumanSkeletonIndexArray,
      humanSkeletonReverseIndexArray: data.m_HumanSkeletonReverseIndexArray,
      rootMotionBoneIndex: data.m_RootMotionBoneIndex,
      rootMotionBoneX: data.m_RootMotionBoneX,
      rootMotionSkeleton: { data: skeleton(data.m_RootMotionSkeleton.data) },
      rootMotionSkeletonPose: { data: skeletonPose(data.m_RootMotionSkeletonPose.data) },
      rootMotionSkeletonIndexArray: data.m_RootMotionSkeletonIndexArray
    };
  }
  function skeletonBoneLimit(data) {
    return {
      min: data.m_Min,
      max: data.m_Max,
      value: data.m_Value,
      length: data.m_Length,
      modified: data.m_Modified
    };
  }
  function humanBone(data) {
    return {
      boneName: data.m_BoneName,
      humanName: data.m_HumanName,
      limit: skeletonBoneLimit(data.m_Limit)
    };
  }
  function skeletonBone(data) {
    return {
      name: data.m_Name,
      parentName: data.m_ParentName,
      position: data.m_Position,
      rotation: data.m_Rotation,
      scale: data.m_Scale
    };
  }
  function humanDescription(data) {
    return {
      human: data.m_Human.map(humanBone),
      skeleton: data.m_Skeleton.map(skeletonBone),
      armTwist: data.m_ArmTwist,
      foreArmTwist: data.m_ForeArmTwist,
      upperLegTwist: data.m_UpperLegTwist,
      legTwist: data.m_LegTwist,
      armStretch: data.m_ArmStretch,
      legStretch: data.m_LegStretch,
      feetSpacing: data.m_FeetSpacing,
      globalScale: data.m_GlobalScale,
      rootMotionBoneName: data.m_RootMotionBoneName,
      hasTranslationDoF: data.m_HasTranslationDoF,
      hasExtraRoot: data.m_HasExtraRoot,
      skeletonHasParents: data.m_SkeletonHasParents
    };
  }
  function toAnimationClipFields(data) {
    const vector3Curve = (c) => ({
      curve: animationCurve(c.curve),
      path: c.path
    });
    return defined({
      ...namedObject(data),
      legacy: data.m_Legacy,
      compressed: data.m_Compressed,
      useHighQualityCurve: data.m_UseHighQualityCurve,
      rotationCurves: data.m_RotationCurves.map((c) => ({
        curve: animationCurve(c.curve),
        path: c.path
      })),
      compressedRotationCurves: data.m_CompressedRotationCurves.map((c) => ({
        path: c.m_Path,
        times: packedInts(c.m_Times),
        values: { numItems: c.m_Values.m_NumItems, data: c.m_Values.m_Data },
        slopes: packedFloats(c.m_Slopes),
        preInfinity: c.m_PreInfinity,
        postInfinity: c.m_PostInfinity
      })),
      eulerCurves: data.m_EulerCurves.map(vector3Curve),
      positionCurves: data.m_PositionCurves.map(vector3Curve),
      scaleCurves: data.m_ScaleCurves.map(vector3Curve),
      floatCurves: data.m_FloatCurves.map((c) => defined({ ...c, curve: animationCurve(c.curve) })),
      pptrCurves: data.m_PPtrCurves,
      sampleRate: data.m_SampleRate,
      wrapMode: data.m_WrapMode,
      bounds: aabb(data.m_Bounds),
      muscleClipSize: data.m_MuscleClipSize,
      muscleClip: clipMuscleConstant(data.m_MuscleClip),
      clipBindingConstant: data.m_ClipBindingConstant,
      hasGenericRootTransform: data.m_HasGenericRootTransform,
      hasMotionFloatCurves: data.m_HasMotionFloatCurves,
      events: data.m_Events
    });
  }
  function animationCurve(curve) {
    return {
      curve: curve.m_Curve,
      preInfinity: curve.m_PreInfinity,
      postInfinity: curve.m_PostInfinity,
      rotationOrder: curve.m_RotationOrder
    };
  }
  function handPose(pose) {
    return {
      grabX: pose.m_GrabX,
      doFArray: pose.m_DoFArray,
      override: pose.m_Override,
      closeOpen: pose.m_CloseOpen,
      inOut: pose.m_InOut,
      grab: pose.m_Grab
    };
  }
  function humanPose(pose) {
    return {
      rootX: pose.m_RootX,
      lookAtPosition: pose.m_LookAtPosition,
      lookAtWeight: pose.m_LookAtWeight,
      goalArray: pose.m_GoalArray.map((goal) => ({
        x: goal.m_X,
        weightT: goal.m_WeightT,
        weightR: goal.m_WeightR,
        hintT: goal.m_HintT,
        hintWeightT: goal.m_HintWeightT
      })),
      leftHandPose: handPose(pose.m_LeftHandPose),
      rightHandPose: handPose(pose.m_RightHandPose),
      doFArray: pose.m_DoFArray,
      tDoFArray: pose.m_TDoFArray
    };
  }
  function clipMuscleConstant(clip) {
    const { m_StreamedClip, m_DenseClip, m_ConstantClip } = clip.m_Clip.data;
    return {
      deltaPose: humanPose(clip.m_DeltaPose),
      startX: clip.m_StartX,
      stopX: clip.m_StopX,
      leftFootStartX: clip.m_LeftFootStartX,
      rightFootStartX: clip.m_RightFootStartX,
      averageSpeed: clip.m_AverageSpeed,
      clip: {
        data: {
          streamedClip: m_StreamedClip,
          denseClip: {
            frameCount: m_DenseClip.m_FrameCount,
            curveCount: m_DenseClip.m_CurveCount,
            sampleRate: m_DenseClip.m_SampleRate,
            beginTime: m_DenseClip.m_BeginTime,
            sampleArray: m_DenseClip.m_SampleArray
          },
          constantClip: m_ConstantClip
        }
      },
      startTime: clip.m_StartTime,
      stopTime: clip.m_StopTime,
      orientationOffsetY: clip.m_OrientationOffsetY,
      level: clip.m_Level,
      cycleOffset: clip.m_CycleOffset,
      averageAngularSpeed: clip.m_AverageAngularSpeed,
      indexArray: clip.m_IndexArray,
      valueArrayDelta: clip.m_ValueArrayDelta.map((d) => ({ start: d.m_Start, stop: d.m_Stop })),
      valueArrayReferencePose: clip.m_ValueArrayReferencePose,
      mirror: clip.m_Mirror,
      loopTime: clip.m_LoopTime,
      loopBlend: clip.m_LoopBlend,
      loopBlendOrientation: clip.m_LoopBlendOrientation,
      loopBlendPositionY: clip.m_LoopBlendPositionY,
      loopBlendPositionXZ: clip.m_LoopBlendPositionXZ,
      startAtOrigin: clip.m_StartAtOrigin,
      keepOriginalOrientation: clip.m_KeepOriginalOrientation,
      keepOriginalPositionY: clip.m_KeepOriginalPositionY,
      keepOriginalPositionXZ: clip.m_KeepOriginalPositionXZ,
      heightFromFeet: clip.m_HeightFromFeet
    };
  }
  function toGameObjectFields(data) {
    return defined({
      ...editorExtension(data),
      component: data.m_Component,
      layer: data.m_Layer,
      name: data.m_Name,
      tag: data.m_Tag,
      isActive: data.m_IsActive
    });
  }
  function toTransformFields(data) {
    return defined({
      ...editorExtension(data),
      gameObject: data.m_GameObject,
      localRotation: data.m_LocalRotation,
      localPosition: data.m_LocalPosition,
      localScale: data.m_LocalScale,
      children: data.m_Children,
      father: data.m_Father
    });
  }
  function toRectTransformFields(data) {
    return defined({
      ...toTransformFields(data),
      anchorMin: data.m_AnchorMin,
      anchorMax: data.m_AnchorMax,
      anchoredPosition: data.m_AnchoredPosition,
      sizeDelta: data.m_SizeDelta,
      pivot: data.m_Pivot
    });
  }
  function toMeshFilterFields(data) {
    return defined({
      ...editorExtension(data),
      gameObject: data.m_GameObject,
      mesh: data.m_Mesh
    });
  }
  function toMeshRendererFields(data) {
    return defined({
      ...rendererFields(data),
      additionalVertexStreams: data.m_AdditionalVertexStreams,
      enlightenVertexStream: data.m_EnlightenVertexStream
    });
  }
  function toSkinnedMeshRendererFields(data) {
    return defined({
      ...rendererFields(data),
      quality: data.m_Quality,
      updateWhenOffscreen: data.m_UpdateWhenOffscreen,
      skinnedMotionVectors: data.m_SkinnedMotionVectors,
      mesh: data.m_Mesh,
      bones: data.m_Bones,
      blendShapeWeights: data.m_BlendShapeWeights,
      rootBone: data.m_RootBone,
      aabb: { center: data.m_AABB.m_Center, extent: data.m_AABB.m_Extent },
      dirtyAABB: data.m_DirtyAABB
    });
  }
  function rendererFields(data) {
    return {
      ...editorExtension(data),
      gameObject: data.m_GameObject,
      enabled: data.m_Enabled,
      castShadows: data.m_CastShadows,
      receiveShadows: data.m_ReceiveShadows,
      dynamicOccludee: data.m_DynamicOccludee,
      staticShadowCaster: data.m_StaticShadowCaster,
      motionVectors: data.m_MotionVectors,
      lightProbeUsage: data.m_LightProbeUsage,
      reflectionProbeUsage: data.m_ReflectionProbeUsage,
      rayTracingMode: data.m_RayTracingMode,
      rayTraceProcedural: data.m_RayTraceProcedural,
      rayTracingAccelStructBuildFlagsOverride: data.m_RayTracingAccelStructBuildFlagsOverride,
      rayTracingAccelStructBuildFlags: data.m_RayTracingAccelStructBuildFlags,
      smallMeshCulling: data.m_SmallMeshCulling,
      forceMeshLod: data.m_ForceMeshLod,
      meshLodSelectionBias: data.m_MeshLodSelectionBias,
      renderingLayerMask: data.m_RenderingLayerMask,
      rendererPriority: data.m_RendererPriority,
      lightmapIndex: data.m_LightmapIndex,
      lightmapIndexDynamic: data.m_LightmapIndexDynamic,
      lightmapTilingOffset: data.m_LightmapTilingOffset,
      lightmapTilingOffsetDynamic: data.m_LightmapTilingOffsetDynamic,
      materials: data.m_Materials,
      staticBatchInfo: data.m_StaticBatchInfo,
      staticBatchRoot: data.m_StaticBatchRoot,
      probeAnchor: data.m_ProbeAnchor,
      lightProbeVolumeOverride: data.m_LightProbeVolumeOverride,
      sortingLayerID: data.m_SortingLayerID,
      sortingLayer: data.m_SortingLayer,
      sortingOrder: data.m_SortingOrder,
      maskInteraction: data.m_MaskInteraction
    };
  }
  function defined(fields) {
    for (const key of Object.keys(fields)) {
      if (fields[key] === void 0)
        delete fields[key];
    }
    return fields;
  }
  function editorExtension(data) {
    return {
      objectHideFlags: data.m_ObjectHideFlags,
      extensionPtr: data.m_ExtensionPtr,
      prefabParentObject: data.m_PrefabParentObject,
      correspondingSourceObject: data.m_CorrespondingSourceObject,
      prefabInternal: data.m_PrefabInternal,
      prefabInstance: data.m_PrefabInstance,
      prefabAsset: data.m_PrefabAsset
    };
  }
  function namedObject(data) {
    return defined({ ...editorExtension(data), name: data.m_Name });
  }
  function texture(data) {
    return defined({
      ...namedObject(data),
      forcedFallbackFormat: data.m_ForcedFallbackFormat,
      downscaleFallback: data.m_DownscaleFallback,
      isAlphaChannelOptional: data.m_IsAlphaChannelOptional
    });
  }
  function textureSettings(settings) {
    return defined({
      filterMode: settings.m_FilterMode,
      aniso: settings.m_Aniso,
      mipBias: settings.m_MipBias,
      wrapMode: settings.m_WrapMode,
      wrapU: settings.m_WrapU,
      wrapV: settings.m_WrapV,
      wrapW: settings.m_WrapW
    });
  }
  function streamedResource(resource) {
    return { source: resource.m_Source, offset: resource.m_Offset, size: resource.m_Size };
  }
  function aabb(box) {
    return { center: box.m_Center, extent: box.m_Extent };
  }
  function subMesh(mesh) {
    return { ...mesh, localAABB: aabb(mesh.localAABB) };
  }
  function vertexData(data) {
    return defined({
      currentChannels: data.m_CurrentChannels,
      vertexCount: data.m_VertexCount,
      channels: data.m_Channels,
      data: data.m_DataSize
    });
  }
  function packedFloats(vector) {
    return {
      numItems: vector.m_NumItems,
      range: vector.m_Range,
      start: vector.m_Start,
      data: vector.m_Data,
      bitSize: vector.m_BitSize
    };
  }
  function packedInts(vector) {
    return { numItems: vector.m_NumItems, data: vector.m_Data, bitSize: vector.m_BitSize };
  }
  function compressedMesh(mesh) {
    return {
      vertices: packedFloats(mesh.m_Vertices),
      uv: packedFloats(mesh.m_UV),
      normals: packedFloats(mesh.m_Normals),
      tangents: packedFloats(mesh.m_Tangents),
      weights: packedInts(mesh.m_Weights),
      normalSigns: packedInts(mesh.m_NormalSigns),
      tangentSigns: packedInts(mesh.m_TangentSigns),
      floatColors: packedFloats(mesh.m_FloatColors),
      boneIndices: packedInts(mesh.m_BoneIndices),
      triangles: packedInts(mesh.m_Triangles),
      uvInfo: mesh.m_UVInfo
    };
  }
  function meshLodInfo(info) {
    const curve = info.m_LodSelectionCurve;
    return {
      lodSelectionCurve: { lodSlope: curve.m_LodSlope, lodBias: curve.m_LodBias },
      numLevels: info.m_NumLevels,
      subMeshes: info.m_SubMeshes.map((subMesh2) => ({
        levels: subMesh2.m_Levels.map((level) => ({
          indexStart: level.m_IndexStart,
          indexCount: level.m_IndexCount
        }))
      }))
    };
  }
  function spriteRenderData(rd) {
    return defined({
      texture: rd.texture,
      alphaTexture: rd.alphaTexture,
      secondaryTextures: rd.secondaryTextures,
      subMeshes: rd.m_SubMeshes?.map(subMesh),
      indexBuffer: rd.m_IndexBuffer,
      vertexData: rd.m_VertexData && vertexData(rd.m_VertexData),
      vertices: rd.vertices,
      indices: rd.indices,
      bindpose: rd.m_Bindpose,
      sourceSkin: rd.m_SourceSkin,
      blendShapes: rd.m_BlendShapes,
      textureRect: rd.textureRect,
      textureRectOffset: rd.textureRectOffset,
      atlasRectOffset: rd.atlasRectOffset,
      settingsRaw: rd.settingsRaw,
      uvTransform: rd.uvTransform,
      downscaleMultiplier: rd.downscaleMultiplier
    });
  }
  function spriteAtlasData(entry) {
    const { "*spriteInstanceData": instance, ...rest } = entry;
    return defined({ ...rest, spriteInstanceData: instance && spriteInstanceData(instance) });
  }
  function spriteInstanceData(data) {
    return {
      spriteName: data.spriteName,
      rect: data.rect,
      border: data.border,
      pivot: data.pivot,
      pixelsToUnits: data.pixelsToUnits,
      indexFormat: data.m_IndexFormat,
      subMeshes: data.m_SubMeshes.map(subMesh),
      indexBuffer: data.m_IndexBuffer,
      vertexData: vertexData(data.m_VertexData),
      bindpose: data.m_Bindpose,
      blendShapes: data.m_BlendShapes,
      spriteBones: data.spriteBones,
      physicsShape: data.physicsShape
    };
  }
  function serializedShader(shader) {
    return defined({
      propInfo: { props: shader.m_PropInfo.m_Props.map(serializedProperty) },
      subShaders: shader.m_SubShaders.map((sub) => ({
        passes: sub.m_Passes.map(serializedPass),
        tags: sub.m_Tags,
        lod: sub.m_LOD
      })),
      keywordNames: shader.m_KeywordNames,
      keywordFlags: shader.m_KeywordFlags,
      name: shader.m_Name,
      customEditorName: shader.m_CustomEditorName,
      fallbackName: shader.m_FallbackName,
      dependencies: shader.m_Dependencies,
      customEditorForRenderPipelines: shader.m_CustomEditorForRenderPipelines,
      disableNoSubshadersMessage: shader.m_DisableNoSubshadersMessage
    });
  }
  function serializedProperty(prop) {
    return {
      name: prop.m_Name,
      description: prop.m_Description,
      attributes: prop.m_Attributes,
      type: prop.m_Type,
      flags: prop.m_Flags,
      "defValue[0]": prop["m_DefValue[0]"],
      "defValue[1]": prop["m_DefValue[1]"],
      "defValue[2]": prop["m_DefValue[2]"],
      "defValue[3]": prop["m_DefValue[3]"],
      defTexture: {
        defaultName: prop.m_DefTexture.m_DefaultName,
        texDim: prop.m_DefTexture.m_TexDim
      }
    };
  }
  function serializedPass(pass) {
    return defined({
      editorDataHash: pass.m_EditorDataHash,
      platforms: pass.m_Platforms,
      localKeywordMask: pass.m_LocalKeywordMask,
      globalKeywordMask: pass.m_GlobalKeywordMask,
      nameIndices: pass.m_NameIndices,
      type: pass.m_Type,
      state: shaderState(pass.m_State),
      programMask: pass.m_ProgramMask,
      progVertex: serializedProgram(pass.progVertex),
      progFragment: serializedProgram(pass.progFragment),
      progGeometry: serializedProgram(pass.progGeometry),
      progHull: serializedProgram(pass.progHull),
      progDomain: serializedProgram(pass.progDomain),
      progRayTracing: pass.progRayTracing && serializedProgram(pass.progRayTracing),
      hasInstancingVariant: pass.m_HasInstancingVariant,
      hasProceduralInstancingVariant: pass.m_HasProceduralInstancingVariant,
      useName: pass.m_UseName,
      name: pass.m_Name,
      textureName: pass.m_TextureName,
      tags: pass.m_Tags,
      serializedKeywordStateMask: pass.m_SerializedKeywordStateMask
    });
  }
  function shaderState(state) {
    const renames = { m_Name: "name", m_Tags: "tags", m_LOD: "lod" };
    return Object.fromEntries(Object.entries(state).map(([key, value]) => [renames[key] ?? key, value]));
  }
  function serializedProgram(program) {
    return defined({
      subPrograms: program.m_SubPrograms.map(subProgram),
      playerSubPrograms: program.m_PlayerSubPrograms?.map((variants) => variants.map((p) => ({
        blobIndex: p.m_BlobIndex,
        keywordIndices: p.m_KeywordIndices,
        shaderRequirements: p.m_ShaderRequirements,
        gpuProgramType: p.m_GpuProgramType
      }))),
      parameterBlobIndices: program.m_ParameterBlobIndices,
      commonParameters: program.m_CommonParameters && programParameters(program.m_CommonParameters),
      serializedKeywordStateMask: program.m_SerializedKeywordStateMask
    });
  }
  function subProgram(sub) {
    const inline = sub.m_VectorParams ? programParameters(sub) : {};
    return defined({
      blobIndex: sub.m_BlobIndex,
      channels: { channels: sub.m_Channels.m_Channels, sourceMap: sub.m_Channels.m_SourceMap },
      globalKeywordIndices: sub.m_GlobalKeywordIndices,
      localKeywordIndices: sub.m_LocalKeywordIndices,
      keywordIndices: sub.m_KeywordIndices,
      shaderHardwareTier: sub.m_ShaderHardwareTier,
      gpuProgramType: sub.m_GpuProgramType,
      ...inline,
      parameters: sub.m_Parameters && programParameters(sub.m_Parameters),
      shaderRequirements: sub.m_ShaderRequirements
    });
  }
  function programParameters(params) {
    return defined({
      vectorParams: params.m_VectorParams.map(vectorParameter),
      matrixParams: params.m_MatrixParams.map(matrixParameter),
      textureParams: params.m_TextureParams.map((t) => defined({
        nameIndex: t.m_NameIndex,
        index: t.m_Index,
        samplerIndex: t.m_SamplerIndex,
        binding: t.m_Binding && binding(t.m_Binding),
        samplerBinding: t.m_SamplerBinding && binding(t.m_SamplerBinding),
        multiSampled: t.m_MultiSampled,
        dim: t.m_Dim
      })),
      bufferParams: params.m_BufferParams.map(bufferBinding),
      constantBuffers: params.m_ConstantBuffers.map((cb) => defined({
        nameIndex: cb.m_NameIndex,
        matrixParams: cb.m_MatrixParams.map(matrixParameter),
        vectorParams: cb.m_VectorParams.map(vectorParameter),
        structParams: cb.m_StructParams.map((sp) => defined({
          nameIndex: sp.m_NameIndex,
          index: sp.m_Index,
          offsetInConstantBuffer: sp.m_OffsetInConstantBuffer,
          arraySize: sp.m_ArraySize,
          structSize: sp.m_StructSize,
          vectorMembers: sp.m_VectorMembers.map(vectorParameter),
          matrixMembers: sp.m_MatrixMembers.map(matrixParameter)
        })),
        size: cb.m_Size,
        isPartialCB: cb.m_IsPartialCB
      })),
      constantBufferBindings: params.m_ConstantBufferBindings.map(bufferBinding),
      uavParams: params.m_UAVParams.map((u) => defined({
        nameIndex: u.m_NameIndex,
        index: u.m_Index,
        originalIndex: u.m_OriginalIndex,
        binding: u.m_Binding && binding(u.m_Binding),
        originalBinding: u.m_OriginalBinding && binding(u.m_OriginalBinding)
      })),
      samplers: params.m_Samplers.map((s) => defined({
        sampler: s.sampler,
        bindPoint: s.bindPoint,
        binding: s.m_Binding && binding(s.m_Binding)
      }))
    });
  }
  function vectorParameter(v) {
    return defined({
      nameIndex: v.m_NameIndex,
      index: v.m_Index,
      offsetInConstantBuffer: v.m_OffsetInConstantBuffer,
      arraySize: v.m_ArraySize,
      type: v.m_Type,
      dim: v.m_Dim
    });
  }
  function matrixParameter(m) {
    return defined({
      nameIndex: m.m_NameIndex,
      index: m.m_Index,
      offsetInConstantBuffer: m.m_OffsetInConstantBuffer,
      arraySize: m.m_ArraySize,
      type: m.m_Type,
      rowCount: m.m_RowCount
    });
  }
  function bufferBinding(b) {
    return defined({
      nameIndex: b.m_NameIndex,
      index: b.m_Index,
      binding: b.m_Binding && binding(b.m_Binding),
      arraySize: b.m_ArraySize,
      resourceType: b.m_ResourceType
    });
  }
  function binding(b) {
    return { encodedData: b.m_EncodedData, slot: b.m_Slot };
  }
  var CLASS_READERS = {
    Texture2D: readTexture2DData,
    Cubemap: (reader, resources) => withImageData(readCubemap(reader), reader, resources),
    Texture2DArray: (reader, resources) => withImageData(readTexture2DArray(reader), reader, resources),
    Texture3D: (reader, resources) => withImageData(readTexture3D(reader), reader, resources),
    AssetBundle: readAssetBundle,
    TextAsset: readTextAsset,
    MonoScript: readMonoScript,
    MonoBehaviour: readMonoBehaviourData,
    Material: readMaterial,
    Shader: readShader,
    AudioClip: readAudioClipData,
    Font: readFont,
    VideoClip: readVideoClipData,
    MovieTexture: readMovieTexture,
    Sprite: readSprite,
    SpriteAtlas: readSpriteAtlas,
    Mesh: readMeshData,
    Avatar: readAvatar,
    AnimatorController: readAnimatorController,
    Animator: readAnimator,
    Animation: readAnimation,
    AnimatorOverrideController: readAnimatorOverrideController,
    AnimationClip: readAnimationClip,
    GameObject: readGameObject,
    Transform: readTransform,
    RectTransform: readRectTransform,
    MeshFilter: readMeshFilter,
    MeshRenderer: readMeshRenderer,
    SkinnedMeshRenderer: readSkinnedMeshRenderer
  };
  var READERS_BY_ID = new Map(Object.keys(CLASS_READERS).map((name) => [
    ClassID[name],
    [name, CLASS_READERS[name]]
  ]));
  function classReaderName(classId) {
    return READERS_BY_ID.get(classId)?.[0];
  }
  function readObjectData(reader, resources) {
    const read = READERS_BY_ID.get(reader.type)?.[1];
    return read ? read(reader, resources) : readTypeTree(reader);
  }
  var FIELD_MAPPERS = {
    Texture2D: toTexture2DFields,
    Cubemap: toCubemapFields,
    Texture2DArray: toTexture2DArrayFields,
    Texture3D: toTexture3DFields,
    AssetBundle: toAssetBundleFields,
    TextAsset: toTextAssetFields,
    MonoScript: toMonoScriptFields,
    MonoBehaviour: toMonoBehaviourFields,
    Material: toMaterialFields,
    Shader: toShaderFields,
    AudioClip: toAudioClipFields,
    Font: toFontFields,
    VideoClip: toVideoClipFields,
    MovieTexture: toMovieTextureFields,
    Sprite: toSpriteFields,
    SpriteAtlas: toSpriteAtlasFields,
    Mesh: toMeshFields,
    Avatar: toAvatarFields,
    AnimatorController: toAnimatorControllerFields,
    Animator: toAnimatorFields,
    Animation: toAnimationFields,
    AnimatorOverrideController: toAnimatorOverrideControllerFields,
    AnimationClip: toAnimationClipFields,
    GameObject: toGameObjectFields,
    Transform: toTransformFields,
    RectTransform: toRectTransformFields,
    MeshFilter: toMeshFilterFields,
    MeshRenderer: toMeshRendererFields,
    SkinnedMeshRenderer: toSkinnedMeshRendererFields
  };
  function readAssetData(reader) {
    const data = reader.read();
    const name = classReaderName(reader.type);
    if (name === void 0)
      return data;
    const map = FIELD_MAPPERS[name];
    return map(data, reader);
  }
  function readTexture2DData(reader, resources) {
    return withImageData(readTexture2D(reader), reader, resources);
  }
  function withImageData(texture2, reader, resources) {
    const inline = texture2["image data"];
    if (inline.length > 0)
      return { ...texture2, imageData: inline, platform: reader.platform };
    const stream = texture2.m_StreamData;
    if (!stream?.path) {
      if (texture2.m_Width === 0 || texture2.m_Height === 0) {
        return { ...texture2, imageData: inline, platform: reader.platform };
      }
      throw new CorruptError(`${classIdName(reader.type) ?? `class ${reader.type}`} ${reader.pathId} has no image data, neither inline nor in a .resS (image data is empty and m_StreamData.path names no file)`);
    }
    if (!resources)
      throw new ResourceNotFoundError(stream.path, baseName(stream.path));
    return { ...texture2, imageData: resources(stream, reader), platform: reader.platform };
  }
  function readMonoBehaviourData(reader) {
    if (typeTreeOf(reader))
      return readTypeTree(reader);
    return readMonoBehaviour(reader);
  }
  var NAMED_CLASSES = /* @__PURE__ */ new Set([
    ClassID.AnimationClip,
    ClassID.AnimatorController,
    ClassID.AnimatorOverrideController,
    ClassID.AssetBundle,
    ClassID.AssetBundleManifest,
    ClassID.AudioClip,
    ClassID.Avatar,
    ClassID.Cubemap,
    ClassID.Font,
    ClassID.Material,
    ClassID.Mesh,
    ClassID.MonoScript,
    ClassID.MovieTexture,
    ClassID.Shader,
    ClassID.Sprite,
    ClassID.SpriteAtlas,
    ClassID.TextAsset,
    ClassID.Texture2D,
    ClassID.Texture2DArray,
    ClassID.Texture3D,
    ClassID.VideoClip
  ]);
  function makeAsset(reader, source, containers, env) {
    const typeName = classIdName(reader.type) ?? `class ${reader.type}`;
    let name;
    let data;
    let read = false;
    const asset = {
      type: classReaderName(reader.type) ?? "Other",
      typeName,
      classId: reader.type,
      get name() {
        if (name === void 0)
          name = inContext(source, reader, () => readName(reader));
        return name;
      },
      get path() {
        return containers().pathOf.get(reader);
      },
      pathId: reader.pathId,
      file: reader.fileName,
      byteSize: reader.byteSize,
      get data() {
        if (!read) {
          data = inContext(source, reader, () => readAssetData(reader));
          read = true;
        }
        return data;
      },
      reader,
      env
    };
    return asset;
  }
  function readName(reader) {
    if (reader.type === ClassID.Shader) {
      try {
        return readShader(reader).m_ParsedForm.m_Name;
      } catch (error) {
        if (!(error instanceof UnsupportedError || error instanceof CorruptError))
          throw error;
      }
    }
    const nodes = reader.serializedType?.nodes;
    if (nodes && nodes.length > 0)
      return readTypeTreeName(reader) ?? "";
    if (NAMED_CLASSES.has(reader.type))
      return readNamedObject(reader).m_Name;
    if (reader.type === ClassID.MonoBehaviour)
      return readMonoBehaviour(reader).m_Name;
    if (reader.type === ClassID.GameObject) {
      try {
        return readGameObjectName(reader);
      } catch (error) {
        if (!(error instanceof UnsupportedError))
          throw error;
      }
    }
    return "";
  }
  function indexContainers(assets, resolve2) {
    const pathOf = /* @__PURE__ */ new Map();
    const byPath = /* @__PURE__ */ new Map();
    for (const bundle of assets) {
      if (bundle.type !== "AssetBundle")
        continue;
      for (const [path, info] of bundle.data.container) {
        const target = resolve2(info.asset, bundle.reader);
        if (target.status !== "found")
          continue;
        if (!pathOf.has(target.object))
          pathOf.set(target.object, path);
        const key = path.toLowerCase();
        if (!byPath.has(key))
          byPath.set(key, target.object);
      }
    }
    return { pathOf, byPath };
  }
  function inContext(source, reader, read) {
    try {
      return read();
    } catch (error) {
      if (error instanceof Error) {
        const typeName = classIdName(reader.type) ?? `class ${reader.type}`;
        error.message = `${source}: ${typeName} ${reader.pathId}: ${error.message}`;
      }
      throw error;
    }
  }
  var resourceReaders = /* @__PURE__ */ new WeakMap();
  function setResourceReader(reader, resources) {
    resourceReaders.set(reader, resources);
  }
  var ObjectReader = class extends BinaryReader {
    /**
     * @param data the whole SerializedFile the object table was read from
     * @param file the parsed header and metadata of `data`
     * @param info one entry of `file.objects`
     * @param fileName the name of the file `data` is, for {@link fileName}:
     *   `load()` passes the last component of its path; omit it when unknown
     * @throws {CorruptError} when the object's data runs past the end of `data`
     */
    constructor(data, file, info, fileName = "") {
      const { pathId, byteStart, byteSize } = info;
      const end = byteStart + byteSize;
      if (end > data.length) {
        throw new CorruptError(`object ${pathId} data at ${byteStart} of ${byteSize} bytes ends at ${end}, past the end of the ${data.length}-byte file`);
      }
      super(data.subarray(byteStart, end), file.bigEndian ? "big" : "little");
      this.pathId = pathId;
      this.type = info.classId;
      this.byteStart = byteStart;
      this.byteSize = byteSize;
      this.serializedType = info.serializedType;
      this.format = file.header.version;
      this.version = file.version;
      this.buildType = file.buildType;
      this.unityVersion = file.unityVersion;
      this.platform = file.targetPlatform;
      this.refTypes = file.refTypes;
      this.fileName = fileName;
    }
    /**
     * Read a Vector3: three floats from Unity 5.4 on, and before it a Vector4
     * whose `w` is read and dropped.
     *
     * @throws {CorruptError} past the end of the object
     */
    readVector3() {
      const [major, minor] = this.version;
      if (major < 5 || major === 5 && minor < 4)
        return readVector4AsVector3(this);
      return { x: this.readFloat32(), y: this.readFloat32(), z: this.readFloat32() };
    }
    /**
     * Read `length` Vector3s (see {@link readVector3}), or an `Int32` count and
     * then that many when `length` is not given.
     *
     * @param length how many to read; omit to read the count from the data
     * @throws {CorruptError} when the count is negative or larger than the bytes
     *   left, or past the end of the object
     */
    readVector3Array(length) {
      const count2 = length ?? readCount(this, "Vector3");
      const out = [];
      for (let i2 = 0; i2 < count2; i2++)
        out.push(this.readVector3());
      return out;
    }
    /**
     * Read an XForm: a Vector3 translation (see {@link readVector3}), a
     * quaternion and a Vector3 scale.
     *
     * @throws {CorruptError} past the end of the object
     */
    readXForm() {
      return { t: this.readVector3(), q: readQuaternion(this), s: this.readVector3() };
    }
    /**
     * Read an XForm stored with Vector4 translation and scale, whatever the
     * version; their `w` is read and dropped, as upstream's conversion to
     * Vector3 does.
     *
     * @throws {CorruptError} past the end of the object
     */
    readXForm4() {
      return {
        t: readVector4AsVector3(this),
        q: readQuaternion(this),
        s: readVector4AsVector3(this)
      };
    }
    /**
     * Read the whole object into a plain JS object by walking its type tree; see
     * the `readTypeTree` function for the value shapes.
     *
     * @throws {UnsupportedError} when the file has no type tree for the object
     *   and none was supplied (`LoadOptions.typeTrees`)
     * @throws {CorruptError} when the data does not match the type tree, or does
     *   not end exactly at `byteSize`
     */
    readTypeTree() {
      return readTypeTree(this);
    }
    /**
     * Read the whole object: with the hardcoded reader of its class when there
     * is one, as upstream does, and with {@link readTypeTree} otherwise.
     *
     * The classes with a hardcoded reader are the keys of `CLASS_READERS` in
     * `classes/registry.ts`, the one list of them, and {@link ObjectData} is the
     * union of what they return; each result type there documents its shape. A
     * reader that needs a resource file (a `Texture2D`'s `.resS` / `.resource`,
     * named by `m_StreamData`) reads it through the env that built this reader.
     *
     * `MonoBehaviour` is the exception: its hardcoded reader reads only the
     * header, so when the file has a type tree, or `load()` was given the
     * script's in `LoadOptions.typeTrees`, `read()` is the whole
     * {@link readTypeTree} result, the script's fields included, and only
     * without one is it the header `readMonoBehaviour` reads.
     *
     * When a hardcoded reader refuses an object, `read()` throws; it does not
     * fall back to the type tree. Call {@link readTypeTree} for that.
     *
     * **`T` is not checked.** It is the caller's claim about the result, an
     * unchecked cast of the `ObjectData` union, and nothing at run time makes it
     * true. Pick it after checking {@link type}, as in
     * `if (obj.type === ClassID.Texture2D) decodeTexture2D(obj.read())`, where
     * it is inferred from the parameter; without it the result is the union.
     * The type system does not stop `decodeTexture2D(obj.read())` on any other
     * class either, so a consumer such as `decodeTexture2D` must validate its
     * input at run time rather than trust the type.
     *
     * @throws {UnsupportedError} of kind `"Unity version"`, with the file's own
     *   `unityVersion` as `found`, when a version-gated class reader has no
     *   layout for the file's version: one it has no layout data for (such as
     *   below Unity 3.4), or an unknown one (`[0, 0, 0, 0]`: version-stripped, or
     *   a loose file below format 7) unless the file's format and the object's
     *   own bytes leave exactly one candidate layout (the rule on epic #36). So
     *   `Texture2D` and `MonoScript` refuse every version-stripped file, while
     *   `TextAsset` (from format 7) and `AssetBundle` (from format 16) read one
     *   where the bytes decide. An editor file's header of an unknown or pre-3.4
     *   version is refused the same way. Each reader's JSDoc gives its exact
     *   conditions.
     * @throws {UnsupportedError} of kind `"build target"`, found `"NoTarget"`,
     *   when a class reader that does not read editor-only fields gets a file
     *   built for the editor (`BuildTarget.NoTarget`), such as a `Texture2D` or
     *   a `MonoScript`. `MonoBehaviour`'s header reader refuses one too, but
     *   `read()` reaches it only when the file has no type tree, and Unity
     *   always writes one into an editor file.
     * @throws {UnsupportedError} for a `Mesh` whose vertices or triangles cannot
     *   be decoded: a submesh of lines or points (kind `"mesh topology"`), a
     *   vertex format Unity does not define or bone data in the wrong kind of
     *   format (`"vertex format"`), more than four bones per vertex
     *   (`"bones per vertex"`)
     * @throws {UnsupportedError} of kind `"object without a type tree"`, naming
     *   the class id and path id, for a class without a hardcoded reader in a
     *   file built without type trees; and whatever else {@link readTypeTree}
     *   refuses
     * @throws {ResourceNotFoundError} when the data is in a resource file that
     *   was not passed to `load()`; always, for data in a resource file, when
     *   this reader was not built by `load()`
     * @throws {CorruptError} when the data does not hold together, for example:
     *   the object ends early, a count or length the reader checks is negative
     *   or runs past the object's end, a reader that reads the whole object
     *   finds bytes left after its last field, or the type tree read does not
     *   end exactly at `byteSize`; when a `Texture2D`'s `m_StreamData.offset` is
     *   2^53 or above, or the resource range runs past the end of its file; when
     *   a `Texture2D` of non-zero size has no image data, inline or in a resource file;
     *   when a `Mesh`'s vertex attributes, indices or packed vectors run past
     *   the bytes that hold them;
     *   and whatever else {@link readTypeTree} throws, such as for a malformed
     *   type tree or an undeclared `[SerializeReference]` type
     */
    read() {
      return readObjectData(this, resourceReaders.get(this));
    }
  };
  function readVector4AsVector3(reader) {
    const v = { x: reader.readFloat32(), y: reader.readFloat32(), z: reader.readFloat32() };
    reader.readFloat32();
    return v;
  }
  function readQuaternion(reader) {
    return {
      x: reader.readFloat32(),
      y: reader.readFloat32(),
      z: reader.readFloat32(),
      w: reader.readFloat32()
    };
  }
  var SCRIPT_ID = /^[0-9a-f]{32}$/i;
  function readTypeTreesOption(option) {
    if (option === null || typeof option !== "object" || Array.isArray(option)) {
      throw new TypeError("typeTrees must be an object of type tree node arrays");
    }
    const out = /* @__PURE__ */ new Map();
    for (const [given, list] of Object.entries(option)) {
      const what = `typeTrees[${JSON.stringify(given)}]`;
      const isId = SCRIPT_ID.test(given);
      const key = isId ? given.toLowerCase() : given;
      if (!isId && !given.includes(":")) {
        throw new RangeError(`${what}: a key is "<assembly>:<namespace>.<class>" or a 32-digit hex script id`);
      }
      if (out.has(key))
        throw new RangeError(`${what}: the same script id is given twice`);
      if (!Array.isArray(list))
        throw new TypeError(`${what} must be an array of nodes`);
      if (list.length === 0)
        throw new RangeError(`${what} is empty`);
      out.set(key, list.map((node, i2) => toNode(node, i2, list, what)));
    }
    return out;
  }
  function toNode(node, i2, list, what) {
    const at = `${what}[${i2}]`;
    if (node === null || typeof node !== "object")
      throw new TypeError(`${at} is not a node`);
    const n = node;
    for (const field of ["type", "name"]) {
      if (typeof n[field] !== "string")
        throw new TypeError(`${at}.${field} must be a string`);
    }
    for (const field of ["level", "byteSize", "metaFlag", "typeFlags", "version"]) {
      const optional = field === "typeFlags" || field === "version";
      if ((n[field] !== void 0 || !optional) && !Number.isInteger(n[field])) {
        throw new TypeError(`${at}.${field} must be an integer`);
      }
    }
    const level = n.level;
    const previous = i2 > 0 ? list[i2 - 1].level : -1;
    if (i2 === 0 ? level !== 0 : level < 1 || level > previous + 1) {
      throw new RangeError(`${at}.level is ${level}; the root is level 0 and each node at most one deeper than the one before`);
    }
    return {
      type: n.type,
      name: n.name,
      byteSize: n.byteSize,
      index: i2,
      typeFlags: n.typeFlags ?? 0,
      version: n.version ?? 0,
      metaFlag: n.metaFlag,
      level,
      typeStrOffset: 0,
      nameStrOffset: 0,
      refTypeHash: 0n
    };
  }
  function supplyTypeTrees(objects, trees2, resolve2) {
    for (const reader of objects) {
      if (reader.type !== ClassID.MonoBehaviour)
        continue;
      const own = reader.serializedType?.nodes;
      if (own && own.length > 0)
        continue;
      let found;
      setTypeTreeSupplier(reader, () => {
        if (found === void 0)
          found = lookUp(reader, trees2, resolve2);
        return found;
      });
    }
  }
  function lookUp(reader, trees2, resolve2) {
    const name = scriptName(reader, resolve2);
    const byName = name === void 0 ? void 0 : trees2.get(name);
    if (byName)
      return { nodes: byName, script: name };
    const id = reader.serializedType?.scriptId;
    if (!id)
      return null;
    const hex = Array.from(id, (b) => b.toString(16).padStart(2, "0")).join("");
    const byId = trees2.get(hex);
    return byId ? { nodes: byId, script: name === void 0 ? hex : `${name} (${hex})` } : null;
  }
  function scriptName(reader, resolve2) {
    try {
      const target = resolve2(readMonoBehaviour(reader).m_Script, reader);
      if (target.status !== "found" || target.object.type !== ClassID.MonoScript)
        return void 0;
      const script = readMonoScript(target.object);
      const ns = script.m_Namespace ? `${script.m_Namespace}.` : "";
      return `${script.m_AssemblyName}:${ns}${script.m_ClassName}`;
    } catch (error) {
      if (error instanceof UnsupportedError || error instanceof CorruptError)
        return void 0;
      throw error;
    }
  }
  var MAX_DEPTH = 16;
  var STRIPPED_VERSION = "0.0.0";
  var SIGNED_CONTAINERS = [
    "UnityFS",
    "UnityWeb",
    "UnityRaw",
    "UnityWebData",
    "UnityArchive"
  ];
  var envIndexes = /* @__PURE__ */ new WeakMap();
  function containerOf(env, object) {
    return envIndexes.get(env)?.().sourceOf.get(object)?.container;
  }
  function load(inputs, options = {}) {
    const { unityVersion, typeTrees } = options;
    if (unityVersion !== void 0) {
      if (typeof unityVersion !== "string")
        throw new TypeError("unityVersion must be a string");
      if (!/^[1-9]\d*\.\d+\.\d+(?:[A-Za-z]+\d+.*)?$/s.test(unityVersion)) {
        throw new RangeError(`unityVersion ${JSON.stringify(unityVersion)} does not name an editor`);
      }
    }
    const supplied = typeTrees === void 0 ? void 0 : readTypeTreesOption(typeTrees);
    const out = { files: [], serialized: [], byName: /* @__PURE__ */ new Map(), lastContainer: 0 };
    const list = isList$1(inputs) ? inputs : [inputs];
    list.forEach((input, index2) => {
      const { name, data } = toInput(input, index2);
      ingest(name, data, 0, false, "", void 0, 0, out);
    });
    let index;
    const indexed = () => {
      if (index)
        return index;
      index = indexSerializedFiles(out.serialized, unityVersion);
      const readResource = env.readResource.bind(env);
      for (const object of index.objects)
        setResourceReader(object, readResource);
      if (supplied)
        supplyTypeTrees(index.objects, supplied, env.resolve.bind(env));
      return index;
    };
    let assetIndex;
    const assetsIndexed = () => {
      if (assetIndex)
        return assetIndex;
      const { objects, sourceOf } = indexed();
      const assetOf = /* @__PURE__ */ new Map();
      const assets = objects.map((object) => {
        const asset = makeAsset(object, sourceOf.get(object).source, containersIndexed, env);
        assetOf.set(object, asset);
        return asset;
      });
      assetIndex = { assets, assetOf };
      return assetIndex;
    };
    let containers;
    const containersIndexed = () => {
      containers ?? (containers = indexContainers(assetsIndexed().assets, env.resolve.bind(env)));
      return containers;
    };
    const env = {
      files: out.files,
      get objects() {
        return indexed().objects;
      },
      *assets(...types) {
        const keep2 = types.length > 0 ? new Set(types) : void 0;
        for (const asset of assetsIndexed().assets) {
          if (!keep2 || keep2.has(asset.type))
            yield asset;
        }
      },
      get(path) {
        const object = containersIndexed().byPath.get(path.toLowerCase());
        return object && assetsIndexed().assetOf.get(object);
      },
      resolve(pptr, from) {
        const { sourceOf, byName } = indexed();
        const source = sourceOf.get(from);
        if (!source) {
          throw new Error(`object ${from.pathId} was not loaded by this env`);
        }
        return resolvePPtr(pptr, source, (fileName) => {
          const candidates2 = byName.get(fileName.toLowerCase());
          return candidates2 && pickByContainer(candidates2, source.container);
        });
      },
      readResource(ref, from) {
        const source = indexed().sourceOf.get(from);
        if (!source) {
          throw new Error(`object ${from.pathId} was not loaded by this env`);
        }
        return readRange(findResource(ref.path, source.container, out.byName), ref);
      }
    };
    envIndexes.set(env, indexed);
    return env;
  }
  function isList$1(inputs) {
    return Array.isArray(inputs);
  }
  function toInput(input, index) {
    const named = typeof input === "object" && input !== null && "data" in input;
    const name = (named ? input.name : void 0) ?? `input ${index}`;
    const data = named ? input.data : input;
    if (data instanceof Uint8Array)
      return { name, data };
    if (Object.prototype.toString.call(data) === "[object ArrayBuffer]") {
      return { name, data: new Uint8Array(data) };
    }
    throw new TypeError(`${name}: expected a Uint8Array, an ArrayBuffer or { name, data }`);
  }
  function findResource(path, container, byName) {
    const fileName = baseName(path);
    const candidates2 = fileName ? byName.get(fileName.toLowerCase()) : void 0;
    if (!candidates2)
      throw new ResourceNotFoundError(path, fileName);
    return pickByContainer(candidates2, container).file;
  }
  function pickByContainer(candidates2, container) {
    return candidates2.find((c) => c.container === container) ?? candidates2[0];
  }
  function readRange({ path, data }, { offset, size }) {
    for (const [what, value] of [["offset", offset], ["size", size]]) {
      if (typeof value === "bigint") {
        throw new RangeError(`${path}: resource ${what} ${value}n is a bigint; convert it to a number, refusing 2^53 and above (D9)`);
      }
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new RangeError(`${path}: resource ${what} ${value} is not a whole number in 0..2^53 (D9)`);
      }
    }
    if (offset + size > data.length) {
      throw new CorruptError(`${path}: resource range ${offset}+${size} runs past the end of ${data.length} bytes`);
    }
    return data.subarray(offset, offset + size);
  }
  function indexSerializedFiles(candidates2, unityVersion) {
    const objects = [];
    const sourceOf = /* @__PURE__ */ new Map();
    const byName = /* @__PURE__ */ new Map();
    for (const { source, path, data, revision, container } of candidates2) {
      let entry;
      try {
        entry = readEntry(path, data, revision, container, source, unityVersion);
      } catch (error) {
        throw withSource(source, error);
      }
      for (const object of entry.objects.values()) {
        objects.push(object);
        sourceOf.set(object, entry);
      }
      const key = entry.name.toLowerCase();
      const same = byName.get(key);
      if (same)
        same.push(entry);
      else
        byName.set(key, [entry]);
    }
    return { objects, sourceOf, byName };
  }
  function readEntry(path, data, revision, container, source, unityVersion) {
    const file = readSerializedFile(data);
    const stripped = file.unityVersion === STRIPPED_VERSION;
    if (revision && (file.header.version < SerializedFileFormatVersion.Unknown_7 || stripped)) {
      setUnityVersion(file, revision);
    }
    if (unityVersion && (file.header.version < SerializedFileFormatVersion.Unknown_7 || stripped) && file.version.every((part) => part === 0)) {
      setUnityVersion(file, unityVersion);
    }
    const name = baseName(path);
    const objects = /* @__PURE__ */ new Map();
    for (const info of file.objects) {
      if (objects.has(info.pathId)) {
        throw new CorruptError(`object table lists path id ${info.pathId} twice`);
      }
      objects.set(info.pathId, new ObjectReader(data, file, info, name));
    }
    return { name, file, objects, container, source };
  }
  function ingest(name, data, depth, packed, trail, revision, container, out) {
    try {
      openFile(name, data, depth, packed, trail, revision, container, out);
    } catch (error) {
      throw withSource(name, error);
    }
  }
  function openFile(name, data, depth, packed, trail, revision, container, out) {
    if (depth > MAX_DEPTH) {
      throw new UnsupportedError("container nesting", depth, `above the ${MAX_DEPTH} level limit`);
    }
    const type = detectFileType(data);
    if (type === "resource" || packed && !SIGNED_CONTAINERS.includes(type)) {
      keep(name, data, type, trail, revision, container, out);
      return;
    }
    const inner = `${trail}${name}: `;
    switch (detectContainer(data)) {
      case "serialized":
        keep(name, data, type, trail, revision, container, out);
        return;
      // Inflating is async (`DecompressionStream`) and this is sync (D4), so
      // `open()` unwraps gzip before it gets here; only a node is ever kept.
      case "gzip":
        throw new UnsupportedError("container", "gzip", "load() is sync and cannot inflate it; pass the file to open(), which unwraps it, or unwrap it with await gunzip(bytes) first");
      case "UnityWebData": {
        const own = ++out.lastContainer;
        for (const file of readWebFile(data).files) {
          ingest(file.path, file.data, depth + 1, true, inner, void 0, own, out);
        }
        return;
      }
      default: {
        const bundle = readBundle(data);
        const { unityRevision } = bundle.header;
        const own = ++out.lastContainer;
        for (const file of bundle.files) {
          ingest(file.path, file.data, depth + 1, true, inner, unityRevision, own, out);
        }
      }
    }
  }
  function keep(name, data, type, trail, revision, container, out) {
    if (type === "serialized") {
      out.serialized.push({ source: `${trail}${name}`, path: name, data, revision, container });
    }
    const file = { path: name, data };
    out.files.push(file);
    const key = baseName(name).toLowerCase();
    const same = out.byName.get(key);
    if (same)
      same.push({ file, container });
    else
      out.byName.set(key, [{ file, container }]);
  }
  function withSource(name, error) {
    if (error instanceof Error)
      error.message = `${name}: ${error.message}`;
    return error;
  }
  var STREAM_READERS = /* @__PURE__ */ new Map([
    [ClassID.Texture2D, [readTexture2D, "m_StreamData"]],
    [ClassID.Cubemap, [readCubemap, "m_StreamData"]],
    [ClassID.Texture2DArray, [readTexture2DArray, "m_StreamData"]],
    [ClassID.Texture3D, [readTexture3D, "m_StreamData"]],
    [ClassID.Mesh, [readMesh, "m_StreamData"]],
    [ClassID.AudioClip, [readAudioClip, "m_Resource"]],
    [ClassID.VideoClip, [readVideoClip, "m_ExternalResources"]]
  ]);
  var F32 = new Float32Array(1);
  var U32 = new Uint32Array(F32.buffer);
  function resolveOrThrow(env, pptr, from, what, classId) {
    const resolution = env.resolve(pptr, from);
    switch (resolution.status) {
      case "found": {
        const object = resolution.object;
        if (classId !== void 0 && object.type !== classId) {
          throw new CorruptError(`${what} (path id ${object.pathId}) is class ${object.type}, not ${classId}`);
        }
        return object;
      }
      case "fileNotLoaded": {
        const { fileName } = resolution;
        const error = new ResourceNotFoundError(fileName, fileName);
        const dependencies = declaredDependencies(env, from);
        error.message = `${what} (path id ${pptr.m_PathID}) is in ${fileName}, which is not loaded: pass it to load() too` + (dependencies.length > 0 ? ` (this bundle declares dependencies: ${dependencies.join(", ")})` : "");
        throw error;
      }
      case "null":
        throw new CorruptError(`${what} is a null pointer`);
      case "fileIdOutOfRange":
        throw new CorruptError(`${what} has file id ${pptr.m_FileID}, past the file's externals`);
      case "objectNotFound":
        throw new CorruptError(`${what} (path id ${pptr.m_PathID}) is not in ${resolution.fileName}`);
    }
  }
  function declaredDependencies(env, from) {
    const container = containerOf(env, from);
    const sameFileOnly = container === void 0 || container === 0;
    const names = /* @__PURE__ */ new Set();
    for (const object of env.objects) {
      if (object.type !== ClassID.AssetBundle)
        continue;
      if (containerOf(env, object) !== container)
        continue;
      if (sameFileOnly && object.fileName !== from.fileName)
        continue;
      const at = object.position;
      try {
        for (const name of readAssetBundle(object).m_Dependencies ?? [])
          names.add(name);
      } catch {
      } finally {
        object.position = at;
      }
    }
    return [...names];
  }
  var TextureFormat = {
    Alpha8: 1,
    ARGB4444: 2,
    RGB24: 3,
    RGBA32: 4,
    ARGB32: 5,
    ARGBFloat: 6,
    RGB565: 7,
    BGR24: 8,
    R16: 9,
    DXT1: 10,
    DXT3: 11,
    DXT5: 12,
    RGBA4444: 13,
    BGRA32: 14,
    RHalf: 15,
    RGHalf: 16,
    RGBAHalf: 17,
    RFloat: 18,
    RGFloat: 19,
    RGBAFloat: 20,
    YUY2: 21,
    RGB9e5Float: 22,
    RGBFloat: 23,
    BC6H: 24,
    BC7: 25,
    BC4: 26,
    BC5: 27,
    DXT1Crunched: 28,
    DXT5Crunched: 29,
    PVRTC_RGB2: 30,
    PVRTC_RGBA2: 31,
    PVRTC_RGB4: 32,
    PVRTC_RGBA4: 33,
    ETC_RGB4: 34,
    ATC_RGB4: 35,
    ATC_RGBA8: 36,
    EAC_R: 41,
    EAC_R_SIGNED: 42,
    EAC_RG: 43,
    EAC_RG_SIGNED: 44,
    ETC2_RGB: 45,
    ETC2_RGBA1: 46,
    ETC2_RGBA8: 47,
    ASTC_RGB_4x4: 48,
    ASTC_RGB_5x5: 49,
    ASTC_RGB_6x6: 50,
    ASTC_RGB_8x8: 51,
    ASTC_RGB_10x10: 52,
    ASTC_RGB_12x12: 53,
    ASTC_RGBA_4x4: 54,
    ASTC_RGBA_5x5: 55,
    ASTC_RGBA_6x6: 56,
    ASTC_RGBA_8x8: 57,
    ASTC_RGBA_10x10: 58,
    ASTC_RGBA_12x12: 59,
    ETC_RGB4_3DS: 60,
    ETC_RGBA8_3DS: 61,
    RG16: 62,
    R8: 63,
    ETC_RGB4Crunched: 64,
    ETC2_RGBA8Crunched: 65,
    ASTC_HDR_4x4: 66,
    ASTC_HDR_5x5: 67,
    ASTC_HDR_6x6: 68,
    ASTC_HDR_8x8: 69,
    ASTC_HDR_10x10: 70,
    ASTC_HDR_12x12: 71,
    RG32: 72,
    RGB48: 73,
    RGBA64: 74
  };
  var GraphicsFormat = {
    R8G8B8A8_SRGB: 4,
    R8G8B8A8_UNorm: 8,
    RGBA_DXT1_SRGB: 96,
    RGBA_DXT1_UNorm: 97,
    RGBA_BC7_SRGB: 108,
    RGBA_BC7_UNorm: 109,
    RGBA_ETC2_SRGB: 123,
    RGBA_ETC2_UNorm: 124,
    RGBA_ASTC4X4_SRGB: 129,
    RGBA_ASTC4X4_UNorm: 130
  };
  var TO_TEXTURE_FORMAT = /* @__PURE__ */ new Map([
    [GraphicsFormat.R8G8B8A8_SRGB, TextureFormat.RGBA32],
    [GraphicsFormat.R8G8B8A8_UNorm, TextureFormat.RGBA32],
    [GraphicsFormat.RGBA_DXT1_SRGB, TextureFormat.DXT1],
    [GraphicsFormat.RGBA_DXT1_UNorm, TextureFormat.DXT1],
    [GraphicsFormat.RGBA_BC7_SRGB, TextureFormat.BC7],
    [GraphicsFormat.RGBA_BC7_UNorm, TextureFormat.BC7],
    [GraphicsFormat.RGBA_ETC2_SRGB, TextureFormat.ETC2_RGBA8],
    [GraphicsFormat.RGBA_ETC2_UNorm, TextureFormat.ETC2_RGBA8],
    [GraphicsFormat.RGBA_ASTC4X4_SRGB, TextureFormat.ASTC_RGB_4x4],
    [GraphicsFormat.RGBA_ASTC4X4_UNorm, TextureFormat.ASTC_RGB_4x4]
  ]);

  // dist/wasm-adapter.mjs
  var import_meta = {};
  var createModule = (() => {
    var _scriptName = self.location.href;
    return (async function(moduleArg = {}) {
      var moduleRtn;
      var Module = moduleArg;
      Module.wasmBinary = Uint8Array.from(atob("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NgIUDAELIANBidkANgIwIANB0Rk2AjQgA0Gl4wA2AjggA0FAayIAIANBMGoQJSAAECZBACECCyADQcAEaiQAIAILRwEBfwJAIAAoAgQiAUEJTwRAQcyJAUEANgIAQRIgARAAQcyJASgCAEHMiQFBADYCAEEBRg0BIABBADYCBAsPC0EAEAMQKwAL/QsBCH8CQCAARQ0AIABBCGsiAyAAQQRrKAIAIgJBeHEiAGohBQJAIAJBAXENACACQQJxRQ0BIAMgAygCACIEayIDQeyFASgCAEkNASAAIARqIQACQAJAAkBB8IUBKAIAIANHBEAgAygCDCEBIARB/wFNBEAgASADKAIIIgJHDQJB3IUBQdyFASgCAEF+IARBA3Z3cTYCAAwFCyADKAIYIQcgASADRwRAIAMoAggiAiABNgIMIAEgAjYCCAwECyADKAIUIgIEfyADQRRqBSADKAIQIgJFDQMgA0EQagshBANAIAQhBiACIgFBFGohBCABKAIUIgINACABQRBqIQQgASgCECICDQALIAZBADYCAAwDCyAFKAIEIgJBA3FBA0cNA0HkhQEgADYCACAFIAJBfnE2AgQgAyAAQQFyNgIEIAUgADYCAA8LIAIgATYCDCABIAI2AggMAgtBACEBCyAHRQ0AAkAgAygCHCIEQQJ0QYyIAWoiAigCACADRgRAIAIgATYCACABDQFB4IUBQeCFASgCAEF+IAR3cTYCAAwCCwJAIAMgBygCEEYEQCAHIAE2AhAMAQsgByABNgIUCyABRQ0BCyABIAc2AhggAygCECICBEAgASACNgIQIAIgATYCGAsgAygCFCICRQ0AIAEgAjYCFCACIAE2AhgLIAMgBU8NACAFKAIEIgRBAXFFDQACQAJAAkACQCAEQQJxRQRAQfSFASgCACAFRgRAQfSFASADNgIAQeiFAUHohQEoAgAgAGoiADYCACADIABBAXI2AgQgA0HwhQEoAgBHDQZB5IUBQQA2AgBB8IUBQQA2AgAPC0HwhQEoAgAiByAFRgRAQfCFASADNgIAQeSFAUHkhQEoAgAgAGoiADYCACADIABBAXI2AgQgACADaiAANgIADwsgBEF4cSAAaiEAIAUoAgwhASAEQf8BTQRAIAUoAggiAiABRgRAQdyFAUHchQEoAgBBfiAEQQN2d3E2AgAMBQsgAiABNgIMIAEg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vg42AiQgAUGn2gA2AiggAUGwA2oiDCABQSBqECUgDBAmCyAAIBByIQwgAyAEdCEVQQAhAANAIAYgACAVaiIRTQRAIAFB0tgANgIQIAFBww42AhQgAUHT4wA2AhggAUGwA2oiDyABQRBqECUgDxAmCyACKAKoASIPIBFBAnQiEWooAgBBf0cEfyABQdLYADYCACABQcUONgIEIAFB6tsANgIIIAFBsANqIg8gARAlIA8QJiACKAKoAQUgDwsgEWogDDYCACAAQQFqIgAgBHZFDQALIA4gA0EBaiIDTw0ACwsgB0EBaiEAIAUgB0cNAAsLIAIgAigCYCABKALwAms2AmAgAiACKAJkIAEoAvQCazYCZCACIAIoAmggASgC+AJrNgJoIAIgAigCbCABKAL8Ams2AmwgAiACKAJwIAEoAoADazYCcCACIAIoAnQgASgChANrNgJ0IAIgAigCeCABKAKIA2s2AnggAiACKAJ8IAEoAowDazYCfCACIAIoAoABIAEoApADazYCgAEgAiACKAKEASABKAKUA2s2AoQBIAIgAigCiAEgASgCmANrNgKIASACIAIoAowBIAEoApwDazYCjAEgAiACKAKQASABKAKgA2s2ApABIAIgAigClAEgASgCpANrNgKUASACIAIoApgBIAEoAqgDazYCmAEgAiACKAKcASABKAKsA2s2ApwBIAJBADYCECACIAItABg2AhQCQCAFIBRNDQADQAJAIAVBAWshACABQaACaiAFQQJ0aigCAA0AIAAiBQ0BDAILCyAKIABBAnRqKAIAIQMgAiALQQFqIgA2AhQgAiADNgIQIAkgC00NAANAIAFBoAJqIABBAnRqKAIABEAgAiAANgIUDAILIABBAWoiACAJTQ0ACwsgAkH//z82AqABIAJBfzYCXCACQSAgAigCCGs2AgxBASEACyABQbAHaiQAIAhBoARqJAAgAAu2YwIrfwF+IwBB0ARrIiIkACAiQSg2AiggIkEoaiEYAkAgAEUNACABQcoASQ0AIBhFDQAgGCgCAEEoRw0AIAAtAAEgAC0AAEEIdHJB+JABRw0AIAAtAAMgAC0AAkEIdHJBygBJDQAgASAAKAAGIgdBGHQgB0GA/gNxQQh0ciAHQQh2QYD+A3EgB0EYdnJySQ0AIBggAC0ADSAALQAMQQh0cjYCBCAYIAAtAA8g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AS0AOSEBIAAgBTYCaCAAQgA3AmwgACAJIAAoAgQgC0EIdGogAUEQdGpqIgE2AmAgACABNgJcIAAgASAFajYCZCAHQbAOakIANwMAQQAhASAHQbgOakEAOgAAQcyJAUEANgIAIAdCADcDqA4gB0EANgK8DkEJIABB3ABqIgkgB0GoDmoQBCEFQcyJASgCAEHMiQFBADYCAEEBRg0BAkAgBUUNACAGQQh0IA1yIRZBACEGQXkhBUF5IQECQANAAkAgBkECdCINIAdBEGpqIAU2AgAgB0GgB2ogDWogATYCACAGQeABRgRAIABBnAJqIQYgACgCoAIiASAWQQNsIgVHBEACQCABIAVLDQAgACgCpAIgBUkEQEHMiQFBADYCAEEHIAYgBSAFIAFBAWpGQQJBABAFQcyJASgCAEHMiQFBADYCAEEBRg0JRQ0EIAAoAqACIQELIAUgAWtBAXQiDUUNACAGKAIAIAFBAXRqQQAgDfwLAAsgACAFNgKgAgsgFg0DIAdBidkANgIAIAdBlAc2AgQgB0HJ2gA2AgggB0HADmoiASAHECUgARAmQQEhAQwEBSANQQRyIg0gB0EQamogBSABQQZKIgtqIgU2AgAgB0GgB2ogDWpBeSABQQFqIAsbIgE2AgBBeSABQQFqIAFBBkoiDRshASAFIA1qIQUgBkECaiEGDAILAAsLIABBAToAqAJBACEBDAELIAYoAgAhBkEAIQVBACEbA0AgCSAHQagOaiINEChBAnQiASAHQaAHaiILaigCACEcIAdBEGoiCCABaigCACEfIAggCSANEChBAnQiAWooAgAhISABIAtqKAIAISsgCyAJIA0QKEECdCIBaigCACEoIBcgASAIaigCAGpBB3EiF0Gp5gBqLQAAISdBASEBIA4gCyAJIA0QKEECdCIkaigCAGpBB3EiDkGp5gBqLQAAISUgESAIICRqKAIAakEHcSIRQanmAGotAAAhKSAaIAsgCSANEChBAnQiJGooAgBqQQdxIhpBqeYAai0AACEjIBkgCCAkaigCAGpBB3EiGUGp5gBqLQAAISogEyALIAkgDRAoQQJ0IixqKAIAakEHcSITQanmAGotAAAhJCAIICxqKAIAISwgCCAJIA0QKEECdCItaigCACEuIAsgLWooAgAhLSAIIAkgDRAoQQJ0Ig1qKAIAIQggCyANaigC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IAdrdiEOIAxBACADIA5LGw0AIAsgB2shBCAHQRB0IRAgACASaigCACADayETIAxFBEADQCANIAIoArABIBNBAXRqIANBAXRqLwEAIgBqLQAAIAdHBEAgAUGJ2QA2AlAgAUGYEjYCVCABQafaADYCWCABQbADaiIFIAFB0ABqECUgBRAmCyAAIBByIQUgAyAEdCEIQQAhAANAIAYgACAIaiIJTQRAIAFBidkANgJAIAFBnhI2AkQgAUHT4wA2AkggAUGwA2oiCiABQUBrECUgChAmCyACKAKoASIKIAlBAnQiCWooAgBBf0cEfyABQYnZADYCMCABQaASNgI0IAFB6tsANgI4IAFBsANqIgogAUEwahAlIAoQJiACKAKoAQUgCgsgCWogBTYCACAAQQFqIgAgBHZFDQALIANBAWohAwwACwALA0AgDSACKAKwASATQQF0aiADQQF0ai8BACIAai0AACAHRwRAIAFBidkANgIgIAFBmBI2AiQgAUGn2gA2AiggAUGwA2oiDCABQSBqECUgDBAmCyAAIBByIQwgAyAEdCEVQQAhAANAIAYgACAVaiIRTQRAIAFBidkANgIQIAFBnhI2AhQgAUHT4wA2AhggAUGwA2oiDyABQRBqECUgDxAmCyACKAKoASIPIBFBAnQiEWooAgBBf0cEfyABQYnZADYCACABQaASNgIEIAFB6tsANgIIIAFBsANqIg8gARAlIA8QJiACKAKoAQUgDwsgEWogDDYCACAAQQFqIgAgBHZFDQALIA4gA0EBaiIDTw0ACwsgB0EBaiEAIAUgB0cNAAsLIAIgAigCYCABKALwAms2AmAgAiACKAJkIAEoAvQCazYCZCACIAIoAmggASgC+AJrNgJoIAIgAigCbCABKAL8Ams2AmwgAiACKAJwIAEoAoADazYCcCACIAIoAnQgASgChANrNgJ0IAIgAigCeCABKAKIA2s2AnggAiACKAJ8IAEoAowDazYCfCACIAIoAoABIAEoApADazYCgAEgAiACKAKEASABKAKUA2s2AoQBIAIgAigCiAEgASgCmANrNgKIASACIAIoAowBIAEoApwDazYCjAEgAiACKAKQASABKAKgA2s2ApABIAIgAigClAEgASgCpANrNgKUASACIAIoApgBIAEoAqgDazYCmAEgAiACKAKcASABKAKsA2s2ApwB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CwUBAAAAAgBBhBkLNQEAAAACAAAAAQAAAAAAAAABAAAAAgAAAAIAAAAAAAAAAQAAAAIAAAACAAAAAAAAAAEAAAACAEHEGQs1AQAAAAIAAAABAAAAAAAAAAEAAAACAAAAAgAAAAAAAAABAAAAAgAAAAEAAAAAAAAAAQAAAAIAQYQaCzUBAAAAAgAAAAEAAAAAAAAAAQAAAAIAAAACAAAAAAAAAAEAAAACAAAAAgAAAAAAAAABAAAAAgBBxBoLNQEAAAACAAAAAQAAAAAAAAABAAAAAgAAAAIAAAAAAAAAAQAAAAIAAAACAAAAAAAAAAEAAAACAEGEGws1AQAAAAIAAAABAAAAAAAAAAEAAAACAAAAAgAAAAAAAAABAAAAAgAAAAIAAAAAAAAAAQAAAAIAQcQbCykBAAAAAgAAAAEAAAAAAAAAAQAAAAIAAAACAAAAAAAAAAEAAAACAAAAAgBBgBwLKQEAAAABAAAAAQAAAAAAAAACAAAAAgAAAAIAAAAAAAAAAgAAAAIAAAACAEG8HAshAQAAAAEAAAABAAAAAQAAAAEAAAACAAAAAgAAAAIAAAABAEGAHQspAQAAAAEAAAABAAAAAAAAAAIAAAACAAAAAgAAAAAAAAACAAAAAgAAAAIAQbwdCy0BAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAEAQYAeCykBAAAAAQAAAAEAAAAAAAAAAgAAAAIAAAACAAAAAAAAAAIAAAACAAAAAgBBvB4LLQEAAAABAAAAAQAAAAEAAAABAAAAAgAAAAIAAAACAAAAAQAAAAIAAAACAAAAAgBBgB8LKQEAAAABAAAAAQAAAAAAAAACAAAAAgAAAAIAAAAAAAAAAgAAAAIAAAACAEG8HwstAQAAAAEAAAABAAAAAQAAAAEAAAACAAAAAgAAAAIAAAABAAAAAgAAAAIAAAACAEGAIAspAQAAAAEAAAABAAAAAAAAAAIAAAACAAAAAgAAAAAAAAACAAAAAgAAAAIAQbwgCyEBAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAEAQewgCwEBAEGAIQspAQAAAAEAAAABAAAAAAAAAAIAAAACAAAAAgAAAAAAAAACAAAAAgAAAAIAQbwhCzEBAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAEAAAABAEGAIgspAQAAAAEAAAABAAAAAAAAAAIAAAACAAAAAgAAAAAAAAACAAAAAgAAAAIAQbwiCzEBAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAEAAAACAAAAAgAAAAIAAAABAEGAIwspAQAAAAEAAAABAAAAAAAAAAIAAAACAAAAAgAAAAAAAAACAAAAAgAAAAIAQbwjCzEBAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAEAAAACAAAAAgAAAAIAAAABAEH8IwsBAgBBjCQLAQIAQZwkC0ECAAAAAgAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAAAAAQAAAAEAAAABAAAAAgBB7CQLAQIAQfwkCwECAEGMJQsBAgBBnCULQQIAAAACAAAAAgAAAAIAAAACAAAAAQAAAAEAAAABAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAEHsJQsBAgBB/CULAQIAQYwmCwECAEGcJgtBAgAAAAIAAAACAAAAAgAAAAIAAAABAAAAAQAAAAEAAAACAAAAAQAAAAEAAAABAAAAAgAAAAEAAAABAAAAAQAAAAIAQewmCwECAEH8JgsBAgBBjCcLAQIAQZwnC1ECAAAAAgAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAAAAAQAAAAEAAAABAAAAAgAAAAIAAAACAAAAAgAAAAIAQfwnCwECAEGMKAsBAgBBnCgLUQIAAAACAAAAAgAAAAIAAAACAAAAAQAAAAEAAAABAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAAAAAQAAAAEAAAABAAAAAgBB/CgLAQIAQYwpCwECAEGcKQtRAgAAAAIAAAACAAAAAgAAAAIAAAABAAAAAQAAAAEAAAACAAAAAQAAAAEAAAABAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAEH8KQsBAgBBjCoLAQIAQZwqC1ECAAAAAgAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAAAAAQAAAAEAAAABAAAAAgAAAAEAAAABAAAAAQAAAAIAQfwqCwECAEGMKwsBAgBBnCsLUQIAAAACAAAAAgAAAAIAAAACAAAAAQAAAAEAAAABAAAAAgAAAAEAAAABAAAAAQAAAAIAAAABAAAAAQAAAAEAAAACAAAAAgAAAAIAAAACAAAAAgBB4CwLjQICAAAAAgAAAAIAAAACAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgBB4C8LDQIAAAACAAAAAgAAAAIAQeAwC40DAgAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAgAAAAIAAAACAAAAAgBB4DQLDQIAAAACAAAAAgAAAAIAQeA1Cw0CAAAAAgAAAAIAAAACAEHgNgupBgIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAACAAAAAgAAAAIAAAACAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAIAAAACAAAAAgAAAAIAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAAAAAAAAEAAAACAAAAAwAAAAQAAAAAAAAABAAAAAQAAAAAAAAAAQAAAAIAAAADAAAABAAAAAEAAAAEAAAABAAAAAAAAAABAAAAAgAAAAMAAAAEAAAAAgAAAAQAAAAEAAAAAAAAAAEAAAACAAAAAwAAAAQAAAADAAAABAAAAAQAAAAAAAAAAQAAAAIAAAADAAAABAAAAAAAAAAEAEGUPQvtAQEAAAACAAAAAwAAAAQAAAABAAAABAAAAAEAAAAAAAAAAQAAAAIAAAADAAAABAAAAAIAAAAEAAAAAgAAAAAAAAABAAAAAgAAAAMAAAAEAAAAAwAAAAQAAAADAAAAAAAAAAEAAAACAAAAAwAAAAQAAAAAAAAAAgAAAAMAAAAAAAAAAQAAAAIAAAADAAAABAAAAAEAAAACAAAAAwAAAAAAAAABAAAAAgAAAAMAAAAEAAAAAgAAAAIAAAADAAAAAAAAAAEAAAACAAAAAwAAAAQAAAADAAAAAgAAAAMAAAAAAAAAAQAAAAIAAAADAAAABABBjD8LYQEAAAAAAAAAAQAAAAIAAAADAAAABAAAAAEAAAAAAAAAAQAAAAAAAAABAAAAAgAAAAMAAAAEAAAAAgAAAAAAAAABAAAAAAAAAAEAAAACAAAAAwAAAAQAAAADAAAAAAAAAAEAQYTAAAtpBAAAAAQAAAAEAAAAAQAAAAEAAAABAAAAAQAAAAEAAAAEAAAABAAAAAQAAAACAAAAAgAAAAIAAAACAAAAAgAAAAQAAAAEAAAABAAAAAMAAAADAAAAAwAAAAMAAAADAAAABAAAAAQAAAAEAEGEwQALaQQAAAAAAAAABAAAAAEAAAABAAAAAQAAAAEAAAABAAAABAAAAAEAAAAEAAAAAgAAAAIAAAACAAAAAgAAAAIAAAAEAAAAAgAAAAQAAAADAAAAAwAAAAMAAAADAAAAAwAAAAQAAAADAAAABABBhMIACwEEAEGQwgALXQEAAAABAAAAAQAAAAEAAAABAAAABAAAAAEAAAABAAAAAgAAAAIAAAACAAAAAgAAAAIAAAAEAAAAAgAAAAIAAAADAAAAAwAAAAMAAAADAAAAAwAAAAQAAAADAAAAAwBBhMMACwEEAEGQwwALXQEAAAABAAAAAQAAAAEAAAABAAAABAAAAAEAAAABAAAAAgAAAAIAAAACAAAAAgAAAAIAAAAEAAAAAgAAAAIAAAADAAAAAwAAAAMAAAADAAAAAwAAAAQAAAADAAAAAwBBjMQACwEEAEGoxAALBQEAAAAEAEHIxAALBQIAAAAEAEHoxAALhQMDAAAABAAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAQAAAAEAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAABAAAAAQAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAAEAAAABAAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAQAAAAEAAAAAgAAAAIAAAACAAAAAgAAAAIAAAACAAAABAAAAAQAAAACAAAAAgAAAAIAAAACAAAAAgAAAAIAAAAEAAAABAAAAAIAAAACAAAAAgAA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b3V0IG9mIG1lbW9yeQAtKyAgIDBYMHgAdW5zaWduZWQgc2hvcnQAdW5zaWduZWQgaW50AGZsb2F0AHVpbnQ2NF90AHNvcnRlZF9wb3MgPCB0b3RhbF91c2VkX3N5bXMAbmV4dF9sZXZlbF9vZnMgPiBjdXJfbGV2ZWxfb2ZzACVzOiVkOiAlcwBjcm5kX2ZyZWU6IGJhZCBwdHIAY3JuZF9yZWFsbG9jOiBiYWQgcHRyAHZlY3RvcgBkZWNvZGVfZWFjcgB1bnNpZ25lZCBjaGFyAC9lbXNkay9lbXNjcmlwdGVuL3N5c3RlbS9saWIvbGliY3h4YWJpL3NyYy9wcml2YXRlX3R5cGVpbmZvLmNwcAAvZW1zZGsvZW1zY3JpcHRlbi9zeXN0ZW0vbGliL2xpYmN4eGFiaS9zcmMvZmFsbGJhY2tfbWFsbG9jLmNwcABzdGQ6OmV4Y2VwdGlvbgB0ZXJtaW5hdGVfaGFuZGxlciB1bmV4cGVjdGVkbHkgdGhyZXcgYW4gZXhjZXB0aW9uAG1vZGVsLm1fY29kZV9zaXplc1tzeW1dID09IGxlbgBib29sAGxlbmd0aAB1bnBhY2tfdW5pdHlfY3J1bmNoAHVucGFja19jcnVuY2gAL3Byb2plY3Qtc3JjL1RleHR1cmUyRERlY29kZXIvdW5pdHljcnVuY2gvY3JuX2RlY29tcC5oAC9wcm9qZWN0LXNyYy9UZXh0dXJlMkREZWNvZGVyL2NydW5jaC9jcm5fZGVjb21wLmgAZGVjb2RlX2VhY3JnAHVuc2lnbmVkIGxvbmcAc3RkOjp3c3RyaW5nAHN0ZDo6c3RyaW5nAHN0ZDo6dTE2c3RyaW5nAHN0ZDo6dTMyc3RyaW5nAGNybmRfbWFsbG9jOiBzaXplIHRvbyBiaWcAcENvZGVzaXplc1tzeW1faW5kZXhdID09IGNvZGVzaXplAGkgPCBtX3NpemUAZmFsc2UAZG91YmxlAHZvaWQAdGVybWluYXRlX2hhbmRsZXIgdW5leHBlY3RlZGx5IHJldHVybmVkAGRlY29kZV9lYWNyX3NpZ25lZABkZWNvZGVfZWFjcmdfc2lnbmVkAGRlY29kZV9hc3RjAGRlY29kZV9wdnJ0YwBzdGQ6OmJhZF9hbGxvYwBudW1fY29kZXNbY10AbV9sb29rdXBbdF0gPT0gY1VJTlQzMl9NQVgAdCAhPSBjVUlOVDMyX01BWABjYXRjaGluZyBhIGNsYXNzIHdpdGhvdXQgYW4gb2JqZWN0PwBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxzaG9ydD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8dW5zaWduZWQgc2hvcnQ+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PGludD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8dW5zaWduZWQgaW50PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxmbG9hdD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8dWludDhfdD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8aW50OF90PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1aW50MTZfdD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8aW50MTZfdD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8dWludDY0X3Q+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PGludDY0X3Q+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PHVpbnQzMl90PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxpbnQzMl90PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxjaGFyPgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1bnNpZ25lZCBjaGFyPgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxzaWduZWQgY2hhcj4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8bG9uZz4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8dW5zaWduZWQgbG9uZz4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8ZG91YmxlPgBkZWNvZGVfYXRjX3JnYmE4AGRlY29kZV9ldGMyYTgAZGVjb2RlX2JjNwBkZWNvZGVfYmM2AGRlY29kZV9iYzUAZGVjb2RlX2JjNABkZWNvZGVfYXRjX3JnYjQAZGVjb2RlX2JjMwBkZWNvZGVfZXRjMgBkZWNvZGVfZXRjMQBkZWNvZGVfYmMxAGRlY29kZV9ldGMyYTEAKCh1aW50MzIpIHJlaW50ZXJwcmV0X2Nhc3Q8dWludHB0cl90PihwX25ldykgJiAoQ1JORF9NSU5fQUxMT0NfQUxJR05NRU5UIC0gMSkpID09IDAAbmV3X2NhcGFjaXR5ICYmIChuZXdfY2FwYWNpdHkgPiBtX2NhcGFjaXR5KQB0IDwgKDFVIDw8IHRhYmxlX2JpdHMpACh0b3RhbF9zeW1zID49IDEpICYmICh0b3RhbF9zeW1zIDw9IHByZWZpeF9jb2Rpbmc6OmNNYXhTdXBwb3J0ZWRTeW1zKQAobnVsbCkAbnVtICYmIChudW0gPT0gfm51bV9jaGVjaykAbWluX25ld19jYXBhY2l0eSA8ICgweDdGRkYwMDAwVSAvIGVsZW1lbnRfc2l6ZSkAKGxlbiA+PSAxKSAmJiAobGVuIDw9IGNNYXhFeHBlY3RlZENvZGVTaXplKQBudW0gJiYgKG51bSA9PSB+cmVpbnRlcnByZXRfY2FzdDx1aW50MzIqPihwKVstMl0pACVzKCV1KTogQXNzZXJ0aW9uIGZhaWx1cmU6ICIlcyIKAEGQ5gALKRESExQACAcJBgoFCwQMAw0CDgEPEAACAwEAAgMEBQYHAQECAgMDAwMEAEHG5gAL2gEBAQABAAEAAAECAQIAAAABAAIBAAIAAAECAwgAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAAAgAAAAIAAAAAAAAABESExQACAcJBgoFCwQMAw0CDgEPEAACAwQFBgcBAAAACAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAACAAAAAgAAAAIAAAAEAAAAAgAAAAQAAAAAAAAAAA0AAAANAAAkDsAAJA7AADsOwAACDQAAE4xMGVtc2NyaXB0ZW4zdmFsRQBwcHBpaQBBsegAC8AHNAAAADQAAJA7AACQOwAAPDsAAHBwcGlpaQAAAAAAAAA0AAAANAAAkDsAAJA7AACQOwAAkDsAAHBwcGlpaWkAADQAAAA0AABwcHAA7DsAAIQ0AABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0loRUUAAOw7AACsNAAATlN0M19fMjEyYmFzaWNfc3RyaW5nSWNOU18xMWNoYXJfdHJhaXRzSWNFRU5TXzlhbGxvY2F0b3JJY0VFRUUAAOw7AAD0NAAATlN0M19fMjEyYmFzaWNfc3RyaW5nSXdOU18xMWNoYXJfdHJhaXRzSXdFRU5TXzlhbGxvY2F0b3JJd0VFRUUAAOw7AAA8NQAATlN0M19fMjEyYmFzaWNfc3RyaW5nSURzTlNfMTFjaGFyX3RyYWl0c0lEc0VFTlNfOWFsbG9jYXRvcklEc0VFRUUAAADsOwAAiDUAAE5TdDNfXzIxMmJhc2ljX3N0cmluZ0lEaU5TXzExY2hhcl90cmFpdHNJRGlFRU5TXzlhbGxvY2F0b3JJRGlFRUVFAAAA7DsAANQ1AABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0ljRUUAAOw7AAD8NQAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJYUVFAADsOwAAJDYAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SXNFRQAA7DsAAEw2AABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0l0RUUAAOw7AAB0NgAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJaUVFAADsOwAAnDYAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SWpFRQAA7DsAAMQ2AABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0lsRUUAAOw7AADsNgAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJbUVFAADsOwAAFDcAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SXhFRQAA7DsAADw3AABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0l5RUUAAOw7AABkNwAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJZkVFAADsOwAAjDcAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SWRFRQAAAAAAABkACwAZGRkAAAAABQAAAAAAAAkAAAAACwAAAAAAAAAAGQAKChkZGQMKBwABAAkLGAAACQYLAAALAAYZAAAAGRkZAEGB8AALIQ4AAAAAAAAAABkACw0ZGRkADQAAAgAJDgAAAAkADgAADgBBu/AACwEMAEHH8AALFRMAAAAAEwAAAAAJDAAAAAAADAAADABB9fAACwEQAEGB8QALFQ8AAAAEDwAAAAAJEAAAAAAAEAAAEABBr/EACwESAEG78QALHhEAAAAAEQAAAAAJEgAAAAAAEgAAEgAAGgAAABoaGgBB8vEACw4aAAAAGhoaAAAAAAAACQBBo/IACwEUAEGv8gALFRcAAAAAFwAAAAAJFAAAAAAAFAAAFABB3fIACwEWAEHp8gALJxUAAAAAFQAAAAAJFgAAAAAAFgAAFgAAMDEyMzQ1Njc4OUFCQ0RFRgBBtPMACwFMAEHc8wALCP//////////AEGg9AALnAYUPAAALDoAACg9AABOMTBfX2N4eGFiaXYxMTZfX3NoaW1fdHlwZV9pbmZvRQAAAAAUPAAAXDoAACA6AABOMTBfX2N4eGFiaXYxMTdfX2NsYXNzX3R5cGVfaW5mb0UAAAAUPAAAjDoAACA6AABOMTBfX2N4eGFiaXYxMTdfX3BiYXNlX3R5cGVfaW5mb0UAAAAUPAAAvDoAAIA6AABOMTBfX2N4eGFiaXYxMTlfX3BvaW50ZXJfdHlwZV9pbmZvRQAAAAAA/DoAAFMAAABUAAAAVQAAAFYAAABXAAAAFDwAAAg7AAAgOgAATjEwX19jeHhhYml2MTIzX19mdW5kYW1lbnRhbF90eXBlX2luZm9FAOg6AAA4OwAAdgAAAOg6AABEOwAAYgAAAOg6AABQOwAAYwAAAOg6AABcOwAAaAAAAOg6AABoOwAAYQAAAOg6AAB0OwAAcwAAAOg6AACAOwAAdAAAAOg6AACMOwAAaQAAAOg6AACYOwAAagAAAOg6AACkOwAAbAAAAOg6AACwOwAAbQAAAOg6AAC8OwAAeAAAAOg6AADIOwAAeQAAAOg6AADUOwAAZgAAAOg6AADgOwAAZAAAAAAAAABQOgAAUwAAAFgAAABVAAAAVgAAAFkAAABaAAAAWwAAAFwAAAAAAAAANDwAAFMAAABdAAAAVQAAAFYAAABZAAAAXgAAAF8AAABgAAAAFDwAAEA8AABQOgAATjEwX19jeHhhYml2MTIwX19zaV9jbGFzc190eXBlX2luZm9FAAAAAAAAAACoPAAATQAAAGEAAABiAAAAAAAAAJA8AABNAAAAYwAAAGQAAADsOwAAmDwAAFN0OWV4Y2VwdGlvbgAAAAAUPAAAtDwAAJA8AABTdDliYWRfYWxsb2MAAAAAAAAAANg8AABGAAAAZQAAAGYAAAAUPAAA5DwAAJA8AABTdDExbG9naWNfZXJyb3IAAAAAAAg9AABGAAAAZwAAAGYAAAAUPAAAFD0AANg8AABTdDEybGVuZ3RoX2Vycm9yAAAAAOw7AAAwPQAAU3Q5dHlwZV9pbmZvAEHA+gALEQoAAAAOAAAAACAAAAAAAAAFAEHc+gALAUkAQfT6AAsOSgAAAEsAAADYPgAAAAQAQYz7AAsBAQBBnPsACwX/////CgBB4PsACwXgRgEAUQ=="), (c) => c.charCodeAt(0));
      var readyPromiseResolve, readyPromiseReject;
      var readyPromise = new Promise((resolve2, reject) => {
        readyPromiseResolve = resolve2;
        readyPromiseReject = reject;
      });
      var ENVIRONMENT_IS_WEB = typeof window == "object";
      var ENVIRONMENT_IS_WORKER = typeof WorkerGlobalScope != "undefined";
      var ENVIRONMENT_IS_NODE = typeof process == "object" && typeof process.versions == "object" && typeof process.versions.node == "string" && process.type != "renderer";
      if (ENVIRONMENT_IS_NODE) {
        const nodeModule = { createRequire: () => () => ({}) };
        const createRequire = nodeModule.createRequire || nodeModule.default.createRequire;
        var require2 = createRequire(import_meta.url);
      }
      var arguments_ = [];
      var thisProgram = "./this.program";
      var quit_ = (status, toThrow) => {
        throw toThrow;
      };
      var scriptDirectory = "";
      function locateFile(path) {
        if (Module["locateFile"]) {
          return Module["locateFile"](path, scriptDirectory);
        }
        return scriptDirectory + path;
      }
      var readAsync, readBinary;
      if (ENVIRONMENT_IS_NODE) {
        var fs = require2("fs");
        var nodePath = require2("path");
        if (false) {
          scriptDirectory = nodePath.dirname(require2("url").fileURLToPath(import_meta.url)) + "/";
        }
        readBinary = (filename) => {
          filename = isFileURI(filename) ? new URL(filename) : filename;
          var ret = fs.readFileSync(filename);
          return ret;
        };
        readAsync = async (filename, binary = true) => {
          filename = isFileURI(filename) ? new URL(filename) : filename;
          var ret = fs.readFileSync(filename, binary ? void 0 : "utf8");
          return ret;
        };
        if (process.argv.length > 1) {
          thisProgram = process.argv[1].replace(/\\/g, "/");
        }
        arguments_ = process.argv.slice(2);
        quit_ = (status, toThrow) => {
          process.exitCode = status;
          throw toThrow;
        };
      } else if (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER) {
        if (ENVIRONMENT_IS_WORKER) {
          scriptDirectory = self.location.href;
        } else if (typeof document != "undefined" && document.currentScript) {
          scriptDirectory = document.currentScript.src;
        }
        if (_scriptName) {
          scriptDirectory = _scriptName;
        }
        if (scriptDirectory.startsWith("blob:")) {
          scriptDirectory = "";
        } else {
          scriptDirectory = scriptDirectory.slice(0, scriptDirectory.replace(/[?#].*/, "").lastIndexOf("/") + 1);
        }
        {
          if (ENVIRONMENT_IS_WORKER) {
            readBinary = (url) => {
              var xhr = new XMLHttpRequest();
              xhr.open("GET", url, false);
              xhr.responseType = "arraybuffer";
              xhr.send(null);
              return new Uint8Array(xhr.response);
            };
          }
          readAsync = async (url) => {
            var response = await fetch(url, { credentials: "same-origin" });
            if (response.ok) {
              return response.arrayBuffer();
            }
            throw new Error(response.status + " : " + response.url);
          };
        }
      } else {
      }
      var out = console.log.bind(console);
      var err2 = console.error.bind(console);
      var wasmBinary;
      var wasmMemory;
      var ABORT = false;
      var HEAP8, HEAPU8, HEAP16, HEAPU16, HEAP32, HEAPU32, HEAPF32, HEAP64, HEAPU64, HEAPF64;
      var runtimeInitialized = false;
      var isFileURI = (filename) => filename.startsWith("file://");
      function updateMemoryViews() {
        var b = wasmMemory.buffer;
        HEAP8 = new Int8Array(b);
        HEAP16 = new Int16Array(b);
        HEAPU8 = new Uint8Array(b);
        HEAPU16 = new Uint16Array(b);
        HEAP32 = new Int32Array(b);
        HEAPU32 = new Uint32Array(b);
        HEAPF32 = new Float32Array(b);
        HEAPF64 = new Float64Array(b);
        HEAP64 = new BigInt64Array(b);
        HEAPU64 = new BigUint64Array(b);
      }
      function preRun() {
      }
      function initRuntime() {
        runtimeInitialized = true;
        wasmExports["M"]();
      }
      function postRun() {
      }
      var runDependencies = 0;
      var dependenciesFulfilled = null;
      function addRunDependency(id) {
        runDependencies++;
      }
      function removeRunDependency(id) {
        runDependencies--;
        if (runDependencies == 0) {
          if (dependenciesFulfilled) {
            var callback = dependenciesFulfilled;
            dependenciesFulfilled = null;
            callback();
          }
        }
      }
      function abort(what) {
        what = "Aborted(" + what + ")";
        err2(what);
        ABORT = true;
        what += ". Build with -sASSERTIONS for more info.";
        var e = new WebAssembly.RuntimeError(what);
        readyPromiseReject(e);
        throw e;
      }
      var wasmBinaryFile;
      function findWasmBinary() {
        if (Module["wasmBinary"]) return Module["wasmBinary"];
        if (Module["locateFile"]) {
          return locateFile("texture2ddecoder.wasm");
        }
        return new URL("texture2ddecoder.wasm", import_meta.url).href;
      }
      function getBinarySync(file) {
        if (readBinary) {
          return readBinary(file);
        }
        throw "both async and sync fetching of the wasm failed";
      }
      async function getWasmBinary(binaryFile) {
        if (Module["wasmBinary"]) return Module["wasmBinary"];
        if (!wasmBinary) {
          try {
            var response = await readAsync(binaryFile);
            return new Uint8Array(response);
          } catch {
          }
        }
        return getBinarySync(binaryFile);
      }
      async function instantiateArrayBuffer(binaryFile, imports) {
        try {
          var binary = await getWasmBinary(binaryFile);
          var instance = await WebAssembly.instantiate(binary, imports);
          return instance;
        } catch (reason) {
          err2(`failed to asynchronously prepare wasm: ${reason}`);
          abort(reason);
        }
      }
      async function instantiateAsync(binary, binaryFile, imports) {
        if (Module["wasmBinary"] && !binary) binary = Module["wasmBinary"];
        if (!binary && typeof WebAssembly.instantiateStreaming == "function" && !ENVIRONMENT_IS_NODE) {
          try {
            var response = fetch(binaryFile, { credentials: "same-origin" });
            var instantiationResult = await WebAssembly.instantiateStreaming(response, imports);
            return instantiationResult;
          } catch (reason) {
            err2(`wasm streaming compile failed: ${reason}`);
            err2("falling back to ArrayBuffer instantiation");
          }
        }
        return instantiateArrayBuffer(binaryFile, imports);
      }
      function getWasmImports() {
        return { a: wasmImports };
      }
      async function createWasm() {
        function receiveInstance(instance, module) {
          wasmExports = instance.exports;
          wasmMemory = wasmExports["L"];
          updateMemoryViews();
          wasmTable = wasmExports["O"];
          removeRunDependency("wasm-instantiate");
          return wasmExports;
        }
        addRunDependency("wasm-instantiate");
        function receiveInstantiationResult(result2) {
          return receiveInstance(result2["instance"]);
        }
        var info = getWasmImports();
        wasmBinaryFile ?? (wasmBinaryFile = findWasmBinary());
        try {
          var result = await instantiateAsync(wasmBinary, wasmBinaryFile, info);
          var exports = receiveInstantiationResult(result);
          return exports;
        } catch (e) {
          readyPromiseReject(e);
          return Promise.reject(e);
        }
      }
      class ExitStatus {
        constructor(status) {
          __publicField(this, "name", "ExitStatus");
          this.message = `Program terminated with exit(${status})`;
          this.status = status;
        }
      }
      var stackRestore = (val) => __emscripten_stack_restore(val);
      var stackSave = () => _emscripten_stack_get_current();
      var exceptionCaught = [];
      var uncaughtExceptionCount = 0;
      var ___cxa_begin_catch = (ptr) => {
        var info = new ExceptionInfo(ptr);
        if (!info.get_caught()) {
          info.set_caught(true);
          uncaughtExceptionCount--;
        }
        info.set_rethrown(false);
        exceptionCaught.push(info);
        ___cxa_increment_exception_refcount(ptr);
        return ___cxa_get_exception_ptr(ptr);
      };
      var exceptionLast = 0;
      class ExceptionInfo {
        constructor(excPtr) {
          this.excPtr = excPtr;
          this.ptr = excPtr - 24;
        }
        set_type(type) {
          HEAPU32[this.ptr + 4 >> 2] = type;
        }
        get_type() {
          return HEAPU32[this.ptr + 4 >> 2];
        }
        set_destructor(destructor) {
          HEAPU32[this.ptr + 8 >> 2] = destructor;
        }
        get_destructor() {
          return HEAPU32[this.ptr + 8 >> 2];
        }
        set_caught(caught) {
          caught = caught ? 1 : 0;
          HEAP8[this.ptr + 12] = caught;
        }
        get_caught() {
          return HEAP8[this.ptr + 12] != 0;
        }
        set_rethrown(rethrown) {
          rethrown = rethrown ? 1 : 0;
          HEAP8[this.ptr + 13] = rethrown;
        }
        get_rethrown() {
          return HEAP8[this.ptr + 13] != 0;
        }
        init(type, destructor) {
          this.set_adjusted_ptr(0);
          this.set_type(type);
          this.set_destructor(destructor);
        }
        set_adjusted_ptr(adjustedPtr) {
          HEAPU32[this.ptr + 16 >> 2] = adjustedPtr;
        }
        get_adjusted_ptr() {
          return HEAPU32[this.ptr + 16 >> 2];
        }
      }
      var setTempRet0 = (val) => __emscripten_tempret_set(val);
      var findMatchingCatch = (args) => {
        var thrown = exceptionLast;
        if (!thrown) {
          setTempRet0(0);
          return 0;
        }
        var info = new ExceptionInfo(thrown);
        info.set_adjusted_ptr(thrown);
        var thrownType = info.get_type();
        if (!thrownType) {
          setTempRet0(0);
          return thrown;
        }
        for (var caughtType of args) {
          if (caughtType === 0 || caughtType === thrownType) {
            break;
          }
          var adjusted_ptr_addr = info.ptr + 16;
          if (___cxa_can_catch(caughtType, thrownType, adjusted_ptr_addr)) {
            setTempRet0(caughtType);
            return thrown;
          }
        }
        setTempRet0(thrownType);
        return thrown;
      };
      var ___cxa_find_matching_catch_2 = () => findMatchingCatch([]);
      var ___cxa_find_matching_catch_3 = (arg0) => findMatchingCatch([arg0]);
      var ___cxa_throw = (ptr, type, destructor) => {
        var info = new ExceptionInfo(ptr);
        info.init(type, destructor);
        exceptionLast = ptr;
        uncaughtExceptionCount++;
        throw exceptionLast;
      };
      var ___resumeException = (ptr) => {
        if (!exceptionLast) {
          exceptionLast = ptr;
        }
        throw exceptionLast;
      };
      var __abort_js = () => abort("");
      var embindRepr = (v) => {
        if (v === null) {
          return "null";
        }
        var t = typeof v;
        if (t === "object" || t === "array" || t === "function") {
          return v.toString();
        } else {
          return "" + v;
        }
      };
      var embind_init_charCodes = () => {
        var codes = new Array(256);
        for (var i2 = 0; i2 < 256; ++i2) {
          codes[i2] = String.fromCharCode(i2);
        }
        embind_charCodes = codes;
      };
      var embind_charCodes;
      var readLatin1String = (ptr) => {
        var ret = "";
        var c = ptr;
        while (HEAPU8[c]) {
          ret += embind_charCodes[HEAPU8[c++]];
        }
        return ret;
      };
      var awaitingDependencies = {};
      var registeredTypes = {};
      var typeDependencies = {};
      var BindingError = Module["BindingError"] = class BindingError extends Error {
        constructor(message) {
          super(message);
          this.name = "BindingError";
        }
      };
      var throwBindingError = (message) => {
        throw new BindingError(message);
      };
      function sharedRegisterType(rawType, registeredInstance, options = {}) {
        var name = registeredInstance.name;
        if (!rawType) {
          throwBindingError(`type "${name}" must have a positive integer typeid pointer`);
        }
        if (registeredTypes.hasOwnProperty(rawType)) {
          if (options.ignoreDuplicateRegistrations) {
            return;
          } else {
            throwBindingError(`Cannot register type '${name}' twice`);
          }
        }
        registeredTypes[rawType] = registeredInstance;
        delete typeDependencies[rawType];
        if (awaitingDependencies.hasOwnProperty(rawType)) {
          var callbacks = awaitingDependencies[rawType];
          delete awaitingDependencies[rawType];
          callbacks.forEach((cb) => cb());
        }
      }
      function registerType(rawType, registeredInstance, options = {}) {
        return sharedRegisterType(rawType, registeredInstance, options);
      }
      var integerReadValueFromPointer = (name, width, signed) => {
        switch (width) {
          case 1:
            return signed ? (pointer) => HEAP8[pointer] : (pointer) => HEAPU8[pointer];
          case 2:
            return signed ? (pointer) => HEAP16[pointer >> 1] : (pointer) => HEAPU16[pointer >> 1];
          case 4:
            return signed ? (pointer) => HEAP32[pointer >> 2] : (pointer) => HEAPU32[pointer >> 2];
          case 8:
            return signed ? (pointer) => HEAP64[pointer >> 3] : (pointer) => HEAPU64[pointer >> 3];
          default:
            throw new TypeError(`invalid integer width (${width}): ${name}`);
        }
      };
      var __embind_register_bigint = (primitiveType, name, size, minRange, maxRange) => {
        name = readLatin1String(name);
        var isUnsignedType = name.indexOf("u") != -1;
        if (isUnsignedType) {
          maxRange = (1n << 64n) - 1n;
        }
        registerType(primitiveType, { name, fromWireType: (value) => value, toWireType: function(destructors, value) {
          if (typeof value != "bigint" && typeof value != "number") {
            throw new TypeError(`Cannot convert "${embindRepr(value)}" to ${this.name}`);
          }
          if (typeof value == "number") {
            value = BigInt(value);
          }
          return value;
        }, argPackAdvance: GenericWireTypeSize, readValueFromPointer: integerReadValueFromPointer(name, size, !isUnsignedType), destructorFunction: null });
      };
      var GenericWireTypeSize = 8;
      var __embind_register_bool = (rawType, name, trueValue, falseValue) => {
        name = readLatin1String(name);
        registerType(rawType, { name, fromWireType: function(wt) {
          return !!wt;
        }, toWireType: function(destructors, o) {
          return o ? trueValue : falseValue;
        }, argPackAdvance: GenericWireTypeSize, readValueFromPointer: function(pointer) {
          return this["fromWireType"](HEAPU8[pointer]);
        }, destructorFunction: null });
      };
      var emval_freelist = [];
      var emval_handles = [];
      var __emval_decref = (handle) => {
        if (handle > 9 && 0 === --emval_handles[handle + 1]) {
          emval_handles[handle] = void 0;
          emval_freelist.push(handle);
        }
      };
      var count_emval_handles = () => emval_handles.length / 2 - 5 - emval_freelist.length;
      var init_emval = () => {
        emval_handles.push(0, 1, void 0, 1, null, 1, true, 1, false, 1);
        Module["count_emval_handles"] = count_emval_handles;
      };
      var Emval = { toValue: (handle) => {
        if (!handle) {
          throwBindingError(`Cannot use deleted val. handle = ${handle}`);
        }
        return emval_handles[handle];
      }, toHandle: (value) => {
        switch (value) {
          case void 0:
            return 2;
          case null:
            return 4;
          case true:
            return 6;
          case false:
            return 8;
          default: {
            const handle = emval_freelist.pop() || emval_handles.length;
            emval_handles[handle] = value;
            emval_handles[handle + 1] = 1;
            return handle;
          }
        }
      } };
      function readPointer(pointer) {
        return this["fromWireType"](HEAPU32[pointer >> 2]);
      }
      var EmValType = { name: "emscripten::val", fromWireType: (handle) => {
        var rv = Emval.toValue(handle);
        __emval_decref(handle);
        return rv;
      }, toWireType: (destructors, value) => Emval.toHandle(value), argPackAdvance: GenericWireTypeSize, readValueFromPointer: readPointer, destructorFunction: null };
      var __embind_register_emval = (rawType) => registerType(rawType, EmValType);
      var floatReadValueFromPointer = (name, width) => {
        switch (width) {
          case 4:
            return function(pointer) {
              return this["fromWireType"](HEAPF32[pointer >> 2]);
            };
          case 8:
            return function(pointer) {
              return this["fromWireType"](HEAPF64[pointer >> 3]);
            };
          default:
            throw new TypeError(`invalid float width (${width}): ${name}`);
        }
      };
      var __embind_register_float = (rawType, name, size) => {
        name = readLatin1String(name);
        registerType(rawType, { name, fromWireType: (value) => value, toWireType: (destructors, value) => value, argPackAdvance: GenericWireTypeSize, readValueFromPointer: floatReadValueFromPointer(name, size), destructorFunction: null });
      };
      var createNamedFunction = (name, func) => Object.defineProperty(func, "name", { value: name });
      var runDestructors = (destructors) => {
        while (destructors.length) {
          var ptr = destructors.pop();
          var del = destructors.pop();
          del(ptr);
        }
      };
      function usesDestructorStack(argTypes) {
        for (var i2 = 1; i2 < argTypes.length; ++i2) {
          if (argTypes[i2] !== null && argTypes[i2].destructorFunction === void 0) {
            return true;
          }
        }
        return false;
      }
      function createJsInvoker(argTypes, isClassMethodFunc, returns, isAsync) {
        var needsDestructorStack = usesDestructorStack(argTypes);
        var argCount = argTypes.length - 2;
        var argsList = [];
        var argsListWired = ["fn"];
        if (isClassMethodFunc) {
          argsListWired.push("thisWired");
        }
        for (var i2 = 0; i2 < argCount; ++i2) {
          argsList.push(`arg${i2}`);
          argsListWired.push(`arg${i2}Wired`);
        }
        argsList = argsList.join(",");
        argsListWired = argsListWired.join(",");
        var invokerFnBody = `return function (${argsList}) {
`;
        if (needsDestructorStack) {
          invokerFnBody += "var destructors = [];\n";
        }
        var dtorStack = needsDestructorStack ? "destructors" : "null";
        var args1 = ["humanName", "throwBindingError", "invoker", "fn", "runDestructors", "retType", "classParam"];
        if (isClassMethodFunc) {
          invokerFnBody += `var thisWired = classParam['toWireType'](${dtorStack}, this);
`;
        }
        for (var i2 = 0; i2 < argCount; ++i2) {
          invokerFnBody += `var arg${i2}Wired = argType${i2}['toWireType'](${dtorStack}, arg${i2});
`;
          args1.push(`argType${i2}`);
        }
        invokerFnBody += (returns || isAsync ? "var rv = " : "") + `invoker(${argsListWired});
`;
        if (needsDestructorStack) {
          invokerFnBody += "runDestructors(destructors);\n";
        } else {
          for (var i2 = isClassMethodFunc ? 1 : 2; i2 < argTypes.length; ++i2) {
            var paramName = i2 === 1 ? "thisWired" : "arg" + (i2 - 2) + "Wired";
            if (argTypes[i2].destructorFunction !== null) {
              invokerFnBody += `${paramName}_dtor(${paramName});
`;
              args1.push(`${paramName}_dtor`);
            }
          }
        }
        if (returns) {
          invokerFnBody += "var ret = retType['fromWireType'](rv);\nreturn ret;\n";
        } else {
        }
        invokerFnBody += "}\n";
        return [args1, invokerFnBody];
      }
      function craftInvokerFunction(humanName, argTypes, classType, cppInvokerFunc, cppTargetFunc, isAsync) {
        var argCount = argTypes.length;
        if (argCount < 2) {
          throwBindingError("argTypes array size mismatch! Must at least get return value and 'this' types!");
        }
        var isClassMethodFunc = argTypes[1] !== null && classType !== null;
        var needsDestructorStack = usesDestructorStack(argTypes);
        var returns = argTypes[0].name !== "void";
        var closureArgs = [humanName, throwBindingError, cppInvokerFunc, cppTargetFunc, runDestructors, argTypes[0], argTypes[1]];
        for (var i2 = 0; i2 < argCount - 2; ++i2) {
          closureArgs.push(argTypes[i2 + 2]);
        }
        if (!needsDestructorStack) {
          for (var i2 = isClassMethodFunc ? 1 : 2; i2 < argTypes.length; ++i2) {
            if (argTypes[i2].destructorFunction !== null) {
              closureArgs.push(argTypes[i2].destructorFunction);
            }
          }
        }
        let [args, invokerFnBody] = createJsInvoker(argTypes, isClassMethodFunc, returns, isAsync);
        var invokerFn = new Function(...args, invokerFnBody)(...closureArgs);
        return createNamedFunction(humanName, invokerFn);
      }
      var ensureOverloadTable = (proto, methodName, humanName) => {
        if (void 0 === proto[methodName].overloadTable) {
          var prevFunc = proto[methodName];
          proto[methodName] = function(...args) {
            if (!proto[methodName].overloadTable.hasOwnProperty(args.length)) {
              throwBindingError(`Function '${humanName}' called with an invalid number of arguments (${args.length}) - expects one of (${proto[methodName].overloadTable})!`);
            }
            return proto[methodName].overloadTable[args.length].apply(this, args);
          };
          proto[methodName].overloadTable = [];
          proto[methodName].overloadTable[prevFunc.argCount] = prevFunc;
        }
      };
      var exposePublicSymbol = (name, value, numArguments) => {
        if (Module.hasOwnProperty(name)) {
          if (void 0 === numArguments || void 0 !== Module[name].overloadTable && void 0 !== Module[name].overloadTable[numArguments]) {
            throwBindingError(`Cannot register public name '${name}' twice`);
          }
          ensureOverloadTable(Module, name, name);
          if (Module[name].overloadTable.hasOwnProperty(numArguments)) {
            throwBindingError(`Cannot register multiple overloads of a function with the same number of arguments (${numArguments})!`);
          }
          Module[name].overloadTable[numArguments] = value;
        } else {
          Module[name] = value;
          Module[name].argCount = numArguments;
        }
      };
      var heap32VectorToArray = (count2, firstElement) => {
        var array = [];
        for (var i2 = 0; i2 < count2; i2++) {
          array.push(HEAPU32[firstElement + i2 * 4 >> 2]);
        }
        return array;
      };
      var InternalError = Module["InternalError"] = class InternalError extends Error {
        constructor(message) {
          super(message);
          this.name = "InternalError";
        }
      };
      var throwInternalError = (message) => {
        throw new InternalError(message);
      };
      var replacePublicSymbol = (name, value, numArguments) => {
        if (!Module.hasOwnProperty(name)) {
          throwInternalError("Replacing nonexistent public symbol");
        }
        if (void 0 !== Module[name].overloadTable && void 0 !== numArguments) {
          Module[name].overloadTable[numArguments] = value;
        } else {
          Module[name] = value;
          Module[name].argCount = numArguments;
        }
      };
      var wasmTableMirror = [];
      var wasmTable;
      var getWasmTableEntry = (funcPtr) => {
        var func = wasmTableMirror[funcPtr];
        if (!func) {
          wasmTableMirror[funcPtr] = func = wasmTable.get(funcPtr);
        }
        return func;
      };
      var embind__requireFunction = (signature, rawFunction, isAsync = false) => {
        signature = readLatin1String(signature);
        function makeDynCaller() {
          var rtn = getWasmTableEntry(rawFunction);
          return rtn;
        }
        var fp = makeDynCaller();
        if (typeof fp != "function") {
          throwBindingError(`unknown function pointer with signature ${signature}: ${rawFunction}`);
        }
        return fp;
      };
      class UnboundTypeError extends Error {
      }
      var getTypeName = (type) => {
        var ptr = ___getTypeName(type);
        var rv = readLatin1String(ptr);
        _free(ptr);
        return rv;
      };
      var throwUnboundTypeError = (message, types) => {
        var unboundTypes = [];
        var seen = {};
        function visit(type) {
          if (seen[type]) {
            return;
          }
          if (registeredTypes[type]) {
            return;
          }
          if (typeDependencies[type]) {
            typeDependencies[type].forEach(visit);
            return;
          }
          unboundTypes.push(type);
          seen[type] = true;
        }
        types.forEach(visit);
        throw new UnboundTypeError(`${message}: ` + unboundTypes.map(getTypeName).join([", "]));
      };
      var whenDependentTypesAreResolved = (myTypes, dependentTypes, getTypeConverters) => {
        myTypes.forEach((type) => typeDependencies[type] = dependentTypes);
        function onComplete(typeConverters2) {
          var myTypeConverters = getTypeConverters(typeConverters2);
          if (myTypeConverters.length !== myTypes.length) {
            throwInternalError("Mismatched type converter count");
          }
          for (var i2 = 0; i2 < myTypes.length; ++i2) {
            registerType(myTypes[i2], myTypeConverters[i2]);
          }
        }
        var typeConverters = new Array(dependentTypes.length);
        var unregisteredTypes = [];
        var registered = 0;
        dependentTypes.forEach((dt, i2) => {
          if (registeredTypes.hasOwnProperty(dt)) {
            typeConverters[i2] = registeredTypes[dt];
          } else {
            unregisteredTypes.push(dt);
            if (!awaitingDependencies.hasOwnProperty(dt)) {
              awaitingDependencies[dt] = [];
            }
            awaitingDependencies[dt].push(() => {
              typeConverters[i2] = registeredTypes[dt];
              ++registered;
              if (registered === unregisteredTypes.length) {
                onComplete(typeConverters);
              }
            });
          }
        });
        if (0 === unregisteredTypes.length) {
          onComplete(typeConverters);
        }
      };
      var getFunctionName = (signature) => {
        signature = signature.trim();
        const argsIndex = signature.indexOf("(");
        if (argsIndex === -1) return signature;
        return signature.slice(0, argsIndex);
      };
      var __embind_register_function = (name, argCount, rawArgTypesAddr, signature, rawInvoker, fn, isAsync, isNonnullReturn) => {
        var argTypes = heap32VectorToArray(argCount, rawArgTypesAddr);
        name = readLatin1String(name);
        name = getFunctionName(name);
        rawInvoker = embind__requireFunction(signature, rawInvoker, isAsync);
        exposePublicSymbol(name, function() {
          throwUnboundTypeError(`Cannot call ${name} due to unbound types`, argTypes);
        }, argCount - 1);
        whenDependentTypesAreResolved([], argTypes, (argTypes2) => {
          var invokerArgsArray = [argTypes2[0], null].concat(argTypes2.slice(1));
          replacePublicSymbol(name, craftInvokerFunction(name, invokerArgsArray, null, rawInvoker, fn, isAsync), argCount - 1);
          return [];
        });
      };
      var __embind_register_integer = (primitiveType, name, size, minRange, maxRange) => {
        name = readLatin1String(name);
        if (maxRange === -1) {
          maxRange = 4294967295;
        }
        var fromWireType = (value) => value;
        if (minRange === 0) {
          var bitshift = 32 - 8 * size;
          fromWireType = (value) => value << bitshift >>> bitshift;
        }
        var isUnsignedType = name.includes("unsigned");
        var checkAssertions = (value, toTypeName) => {
        };
        var toWireType;
        if (isUnsignedType) {
          toWireType = function(destructors, value) {
            checkAssertions(value, this.name);
            return value >>> 0;
          };
        } else {
          toWireType = function(destructors, value) {
            checkAssertions(value, this.name);
            return value;
          };
        }
        registerType(primitiveType, { name, fromWireType, toWireType, argPackAdvance: GenericWireTypeSize, readValueFromPointer: integerReadValueFromPointer(name, size, minRange !== 0), destructorFunction: null });
      };
      var __embind_register_memory_view = (rawType, dataTypeIndex, name) => {
        var typeMapping = [Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array];
        var TA = typeMapping[dataTypeIndex];
        function decodeMemoryView(handle) {
          var size = HEAPU32[handle >> 2];
          var data = HEAPU32[handle + 4 >> 2];
          return new TA(HEAP8.buffer, data, size);
        }
        name = readLatin1String(name);
        registerType(rawType, { name, fromWireType: decodeMemoryView, argPackAdvance: GenericWireTypeSize, readValueFromPointer: decodeMemoryView }, { ignoreDuplicateRegistrations: true });
      };
      var stringToUTF8Array = (str, heap, outIdx, maxBytesToWrite) => {
        if (!(maxBytesToWrite > 0)) return 0;
        var startIdx = outIdx;
        var endIdx = outIdx + maxBytesToWrite - 1;
        for (var i2 = 0; i2 < str.length; ++i2) {
          var u = str.charCodeAt(i2);
          if (u >= 55296 && u <= 57343) {
            var u1 = str.charCodeAt(++i2);
            u = 65536 + ((u & 1023) << 10) | u1 & 1023;
          }
          if (u <= 127) {
            if (outIdx >= endIdx) break;
            heap[outIdx++] = u;
          } else if (u <= 2047) {
            if (outIdx + 1 >= endIdx) break;
            heap[outIdx++] = 192 | u >> 6;
            heap[outIdx++] = 128 | u & 63;
          } else if (u <= 65535) {
            if (outIdx + 2 >= endIdx) break;
            heap[outIdx++] = 224 | u >> 12;
            heap[outIdx++] = 128 | u >> 6 & 63;
            heap[outIdx++] = 128 | u & 63;
          } else {
            if (outIdx + 3 >= endIdx) break;
            heap[outIdx++] = 240 | u >> 18;
            heap[outIdx++] = 128 | u >> 12 & 63;
            heap[outIdx++] = 128 | u >> 6 & 63;
            heap[outIdx++] = 128 | u & 63;
          }
        }
        heap[outIdx] = 0;
        return outIdx - startIdx;
      };
      var stringToUTF8 = (str, outPtr, maxBytesToWrite) => stringToUTF8Array(str, HEAPU8, outPtr, maxBytesToWrite);
      var lengthBytesUTF8 = (str) => {
        var len = 0;
        for (var i2 = 0; i2 < str.length; ++i2) {
          var c = str.charCodeAt(i2);
          if (c <= 127) {
            len++;
          } else if (c <= 2047) {
            len += 2;
          } else if (c >= 55296 && c <= 57343) {
            len += 4;
            ++i2;
          } else {
            len += 3;
          }
        }
        return len;
      };
      var UTF8Decoder = typeof TextDecoder != "undefined" ? new TextDecoder() : void 0;
      var UTF8ArrayToString = (heapOrArray, idx = 0, maxBytesToRead = NaN) => {
        var endIdx = idx + maxBytesToRead;
        var endPtr = idx;
        while (heapOrArray[endPtr] && !(endPtr >= endIdx)) ++endPtr;
        if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) {
          return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
        }
        var str = "";
        while (idx < endPtr) {
          var u0 = heapOrArray[idx++];
          if (!(u0 & 128)) {
            str += String.fromCharCode(u0);
            continue;
          }
          var u1 = heapOrArray[idx++] & 63;
          if ((u0 & 224) == 192) {
            str += String.fromCharCode((u0 & 31) << 6 | u1);
            continue;
          }
          var u2 = heapOrArray[idx++] & 63;
          if ((u0 & 240) == 224) {
            u0 = (u0 & 15) << 12 | u1 << 6 | u2;
          } else {
            u0 = (u0 & 7) << 18 | u1 << 12 | u2 << 6 | heapOrArray[idx++] & 63;
          }
          if (u0 < 65536) {
            str += String.fromCharCode(u0);
          } else {
            var ch = u0 - 65536;
            str += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
          }
        }
        return str;
      };
      var UTF8ToString = (ptr, maxBytesToRead) => ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead) : "";
      var __embind_register_std_string = (rawType, name) => {
        name = readLatin1String(name);
        var stdStringIsUTF8 = true;
        registerType(rawType, { name, fromWireType(value) {
          var length = HEAPU32[value >> 2];
          var payload = value + 4;
          var str;
          if (stdStringIsUTF8) {
            var decodeStartPtr = payload;
            for (var i2 = 0; i2 <= length; ++i2) {
              var currentBytePtr = payload + i2;
              if (i2 == length || HEAPU8[currentBytePtr] == 0) {
                var maxRead = currentBytePtr - decodeStartPtr;
                var stringSegment = UTF8ToString(decodeStartPtr, maxRead);
                if (str === void 0) {
                  str = stringSegment;
                } else {
                  str += String.fromCharCode(0);
                  str += stringSegment;
                }
                decodeStartPtr = currentBytePtr + 1;
              }
            }
          } else {
            var a = new Array(length);
            for (var i2 = 0; i2 < length; ++i2) {
              a[i2] = String.fromCharCode(HEAPU8[payload + i2]);
            }
            str = a.join("");
          }
          _free(value);
          return str;
        }, toWireType(destructors, value) {
          if (value instanceof ArrayBuffer) {
            value = new Uint8Array(value);
          }
          var length;
          var valueIsOfTypeString = typeof value == "string";
          if (!(valueIsOfTypeString || ArrayBuffer.isView(value) && value.BYTES_PER_ELEMENT == 1)) {
            throwBindingError("Cannot pass non-string to std::string");
          }
          if (stdStringIsUTF8 && valueIsOfTypeString) {
            length = lengthBytesUTF8(value);
          } else {
            length = value.length;
          }
          var base = _malloc(4 + length + 1);
          var ptr = base + 4;
          HEAPU32[base >> 2] = length;
          if (valueIsOfTypeString) {
            if (stdStringIsUTF8) {
              stringToUTF8(value, ptr, length + 1);
            } else {
              for (var i2 = 0; i2 < length; ++i2) {
                var charCode = value.charCodeAt(i2);
                if (charCode > 255) {
                  _free(base);
                  throwBindingError("String has UTF-16 code units that do not fit in 8 bits");
                }
                HEAPU8[ptr + i2] = charCode;
              }
            }
          } else {
            HEAPU8.set(value, ptr);
          }
          if (destructors !== null) {
            destructors.push(_free, base);
          }
          return base;
        }, argPackAdvance: GenericWireTypeSize, readValueFromPointer: readPointer, destructorFunction(ptr) {
          _free(ptr);
        } });
      };
      var UTF16Decoder = typeof TextDecoder != "undefined" ? new TextDecoder("utf-16le") : void 0;
      var UTF16ToString = (ptr, maxBytesToRead) => {
        var endPtr = ptr;
        var idx = endPtr >> 1;
        var maxIdx = idx + maxBytesToRead / 2;
        while (!(idx >= maxIdx) && HEAPU16[idx]) ++idx;
        endPtr = idx << 1;
        if (endPtr - ptr > 32 && UTF16Decoder) return UTF16Decoder.decode(HEAPU8.subarray(ptr, endPtr));
        var str = "";
        for (var i2 = 0; !(i2 >= maxBytesToRead / 2); ++i2) {
          var codeUnit = HEAP16[ptr + i2 * 2 >> 1];
          if (codeUnit == 0) break;
          str += String.fromCharCode(codeUnit);
        }
        return str;
      };
      var stringToUTF16 = (str, outPtr, maxBytesToWrite) => {
        maxBytesToWrite ?? (maxBytesToWrite = 2147483647);
        if (maxBytesToWrite < 2) return 0;
        maxBytesToWrite -= 2;
        var startPtr = outPtr;
        var numCharsToWrite = maxBytesToWrite < str.length * 2 ? maxBytesToWrite / 2 : str.length;
        for (var i2 = 0; i2 < numCharsToWrite; ++i2) {
          var codeUnit = str.charCodeAt(i2);
          HEAP16[outPtr >> 1] = codeUnit;
          outPtr += 2;
        }
        HEAP16[outPtr >> 1] = 0;
        return outPtr - startPtr;
      };
      var lengthBytesUTF16 = (str) => str.length * 2;
      var UTF32ToString = (ptr, maxBytesToRead) => {
        var i2 = 0;
        var str = "";
        while (!(i2 >= maxBytesToRead / 4)) {
          var utf32 = HEAP32[ptr + i2 * 4 >> 2];
          if (utf32 == 0) break;
          ++i2;
          if (utf32 >= 65536) {
            var ch = utf32 - 65536;
            str += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
          } else {
            str += String.fromCharCode(utf32);
          }
        }
        return str;
      };
      var stringToUTF32 = (str, outPtr, maxBytesToWrite) => {
        maxBytesToWrite ?? (maxBytesToWrite = 2147483647);
        if (maxBytesToWrite < 4) return 0;
        var startPtr = outPtr;
        var endPtr = startPtr + maxBytesToWrite - 4;
        for (var i2 = 0; i2 < str.length; ++i2) {
          var codeUnit = str.charCodeAt(i2);
          if (codeUnit >= 55296 && codeUnit <= 57343) {
            var trailSurrogate = str.charCodeAt(++i2);
            codeUnit = 65536 + ((codeUnit & 1023) << 10) | trailSurrogate & 1023;
          }
          HEAP32[outPtr >> 2] = codeUnit;
          outPtr += 4;
          if (outPtr + 4 > endPtr) break;
        }
        HEAP32[outPtr >> 2] = 0;
        return outPtr - startPtr;
      };
      var lengthBytesUTF32 = (str) => {
        var len = 0;
        for (var i2 = 0; i2 < str.length; ++i2) {
          var codeUnit = str.charCodeAt(i2);
          if (codeUnit >= 55296 && codeUnit <= 57343) ++i2;
          len += 4;
        }
        return len;
      };
      var __embind_register_std_wstring = (rawType, charSize, name) => {
        name = readLatin1String(name);
        var decodeString, encodeString, readCharAt, lengthBytesUTF;
        if (charSize === 2) {
          decodeString = UTF16ToString;
          encodeString = stringToUTF16;
          lengthBytesUTF = lengthBytesUTF16;
          readCharAt = (pointer) => HEAPU16[pointer >> 1];
        } else if (charSize === 4) {
          decodeString = UTF32ToString;
          encodeString = stringToUTF32;
          lengthBytesUTF = lengthBytesUTF32;
          readCharAt = (pointer) => HEAPU32[pointer >> 2];
        }
        registerType(rawType, { name, fromWireType: (value) => {
          var length = HEAPU32[value >> 2];
          var str;
          var decodeStartPtr = value + 4;
          for (var i2 = 0; i2 <= length; ++i2) {
            var currentBytePtr = value + 4 + i2 * charSize;
            if (i2 == length || readCharAt(currentBytePtr) == 0) {
              var maxReadBytes = currentBytePtr - decodeStartPtr;
              var stringSegment = decodeString(decodeStartPtr, maxReadBytes);
              if (str === void 0) {
                str = stringSegment;
              } else {
                str += String.fromCharCode(0);
                str += stringSegment;
              }
              decodeStartPtr = currentBytePtr + charSize;
            }
          }
          _free(value);
          return str;
        }, toWireType: (destructors, value) => {
          if (!(typeof value == "string")) {
            throwBindingError(`Cannot pass non-string to C++ string type ${name}`);
          }
          var length = lengthBytesUTF(value);
          var ptr = _malloc(4 + length + charSize);
          HEAPU32[ptr >> 2] = length / charSize;
          encodeString(value, ptr + 4, length + charSize);
          if (destructors !== null) {
            destructors.push(_free, ptr);
          }
          return ptr;
        }, argPackAdvance: GenericWireTypeSize, readValueFromPointer: readPointer, destructorFunction(ptr) {
          _free(ptr);
        } });
      };
      var __embind_register_void = (rawType, name) => {
        name = readLatin1String(name);
        registerType(rawType, { isVoid: true, name, argPackAdvance: 0, fromWireType: () => void 0, toWireType: (destructors, o) => void 0 });
      };
      var requireRegisteredType = (rawType, humanName) => {
        var impl = registeredTypes[rawType];
        if (void 0 === impl) {
          throwBindingError(`${humanName} has unknown type ${getTypeName(rawType)}`);
        }
        return impl;
      };
      var emval_returnValue = (returnType, destructorsRef, handle) => {
        var destructors = [];
        var result = returnType["toWireType"](destructors, handle);
        if (destructors.length) {
          HEAPU32[destructorsRef >> 2] = Emval.toHandle(destructors);
        }
        return result;
      };
      var __emval_as = (handle, returnType, destructorsRef) => {
        handle = Emval.toValue(handle);
        returnType = requireRegisteredType(returnType, "emval::as");
        return emval_returnValue(returnType, destructorsRef, handle);
      };
      var __emval_get_property = (handle, key) => {
        handle = Emval.toValue(handle);
        key = Emval.toValue(key);
        return Emval.toHandle(handle[key]);
      };
      var __emval_incref = (handle) => {
        if (handle > 9) {
          emval_handles[handle + 1] += 1;
        }
      };
      var emval_symbols = {};
      var getStringOrSymbol = (address) => {
        var symbol = emval_symbols[address];
        if (symbol === void 0) {
          return readLatin1String(address);
        }
        return symbol;
      };
      var __emval_new_cstring = (v) => Emval.toHandle(getStringOrSymbol(v));
      var __emval_run_destructors = (handle) => {
        var destructors = Emval.toValue(handle);
        runDestructors(destructors);
        __emval_decref(handle);
      };
      var __emval_take_value = (type, arg) => {
        type = requireRegisteredType(type, "_emval_take_value");
        var v = type["readValueFromPointer"](arg);
        return Emval.toHandle(v);
      };
      var getHeapMax = () => 2147483648;
      var alignMemory = (size, alignment) => Math.ceil(size / alignment) * alignment;
      var growMemory = (size) => {
        var b = wasmMemory.buffer;
        var pages = (size - b.byteLength + 65535) / 65536 | 0;
        try {
          wasmMemory.grow(pages);
          updateMemoryViews();
          return 1;
        } catch (e) {
        }
      };
      var _emscripten_resize_heap = (requestedSize) => {
        var oldSize = HEAPU8.length;
        requestedSize >>>= 0;
        var maxHeapSize = getHeapMax();
        if (requestedSize > maxHeapSize) {
          return false;
        }
        for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
          var overGrownHeapSize = oldSize * (1 + 0.2 / cutDown);
          overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296);
          var newSize = Math.min(maxHeapSize, alignMemory(Math.max(requestedSize, overGrownHeapSize), 65536));
          var replacement = growMemory(newSize);
          if (replacement) {
            return true;
          }
        }
        return false;
      };
      var printCharBuffers = [null, [], []];
      var printChar = (stream, curr) => {
        var buffer = printCharBuffers[stream];
        if (curr === 0 || curr === 10) {
          (stream === 1 ? out : err2)(UTF8ArrayToString(buffer));
          buffer.length = 0;
        } else {
          buffer.push(curr);
        }
      };
      var _fd_write = (fd2, iov, iovcnt, pnum) => {
        var num = 0;
        for (var i2 = 0; i2 < iovcnt; i2++) {
          var ptr = HEAPU32[iov >> 2];
          var len = HEAPU32[iov + 4 >> 2];
          iov += 8;
          for (var j = 0; j < len; j++) {
            printChar(fd2, HEAPU8[ptr + j]);
          }
          num += len;
        }
        HEAPU32[pnum >> 2] = num;
        return 0;
      };
      var getCFunc = (ident) => {
        var func = Module["_" + ident];
        return func;
      };
      var writeArrayToMemory = (array, buffer) => {
        HEAP8.set(array, buffer);
      };
      var stackAlloc = (sz) => __emscripten_stack_alloc(sz);
      var stringToUTF8OnStack = (str) => {
        var size = lengthBytesUTF8(str) + 1;
        var ret = stackAlloc(size);
        stringToUTF8(str, ret, size);
        return ret;
      };
      var ccall = (ident, returnType, argTypes, args, opts) => {
        var toC = { string: (str) => {
          var ret2 = 0;
          if (str !== null && str !== void 0 && str !== 0) {
            ret2 = stringToUTF8OnStack(str);
          }
          return ret2;
        }, array: (arr) => {
          var ret2 = stackAlloc(arr.length);
          writeArrayToMemory(arr, ret2);
          return ret2;
        } };
        function convertReturnValue(ret2) {
          if (returnType === "string") {
            return UTF8ToString(ret2);
          }
          if (returnType === "boolean") return Boolean(ret2);
          return ret2;
        }
        var func = getCFunc(ident);
        var cArgs = [];
        var stack = 0;
        if (args) {
          for (var i2 = 0; i2 < args.length; i2++) {
            var converter = toC[argTypes[i2]];
            if (converter) {
              if (stack === 0) stack = stackSave();
              cArgs[i2] = converter(args[i2]);
            } else {
              cArgs[i2] = args[i2];
            }
          }
        }
        var ret = func(...cArgs);
        function onDone(ret2) {
          if (stack !== 0) stackRestore(stack);
          return convertReturnValue(ret2);
        }
        ret = onDone(ret);
        return ret;
      };
      var cwrap = (ident, returnType, argTypes, opts) => {
        var numericArgs = !argTypes || argTypes.every((type) => type === "number" || type === "boolean");
        var numericRet = returnType !== "string";
        if (numericRet && numericArgs && !opts) {
          return getCFunc(ident);
        }
        return (...args) => ccall(ident, returnType, argTypes, args, opts);
      };
      embind_init_charCodes();
      init_emval();
      {
      }
      Module["ccall"] = ccall;
      Module["cwrap"] = cwrap;
      var wasmImports = { p: ___cxa_begin_catch, b: ___cxa_find_matching_catch_2, d: ___cxa_find_matching_catch_3, t: ___cxa_throw, c: ___resumeException, v: __abort_js, s: __embind_register_bigint, A: __embind_register_bool, y: __embind_register_emval, r: __embind_register_float, g: __embind_register_function, l: __embind_register_integer, h: __embind_register_memory_view, z: __embind_register_std_string, n: __embind_register_std_wstring, B: __embind_register_void, I: __emval_as, K: __emval_decref, J: __emval_get_property, u: __emval_incref, m: __emval_new_cstring, H: __emval_run_destructors, G: __emval_take_value, x: _emscripten_resize_heap, q: _fd_write, k: invoke_diii, j: invoke_ii, e: invoke_iii, F: invoke_iiiii, f: invoke_iiiiii, E: invoke_iiiiiii, w: invoke_v, a: invoke_vi, o: invoke_vii, D: invoke_viiii, i: invoke_viiiii, C: invoke_viiiiii };
      var wasmExports = await createWasm();
      var ___wasm_call_ctors = wasmExports["M"];
      var _malloc = wasmExports["N"];
      var _free = wasmExports["P"];
      var ___getTypeName = wasmExports["Q"];
      var _setThrew = wasmExports["R"];
      var __emscripten_tempret_set = wasmExports["S"];
      var __emscripten_stack_restore = wasmExports["T"];
      var __emscripten_stack_alloc = wasmExports["U"];
      var _emscripten_stack_get_current = wasmExports["V"];
      var ___cxa_increment_exception_refcount = wasmExports["W"];
      var ___cxa_can_catch = wasmExports["X"];
      var ___cxa_get_exception_ptr = wasmExports["Y"];
      function invoke_iii(index, a1, a2) {
        var sp = stackSave();
        try {
          return getWasmTableEntry(index)(a1, a2);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_iiiiii(index, a1, a2, a3, a4, a5) {
        var sp = stackSave();
        try {
          return getWasmTableEntry(index)(a1, a2, a3, a4, a5);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_ii(index, a1) {
        var sp = stackSave();
        try {
          return getWasmTableEntry(index)(a1);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_vi(index, a1) {
        var sp = stackSave();
        try {
          getWasmTableEntry(index)(a1);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_viiiii(index, a1, a2, a3, a4, a5) {
        var sp = stackSave();
        try {
          getWasmTableEntry(index)(a1, a2, a3, a4, a5);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_diii(index, a1, a2, a3) {
        var sp = stackSave();
        try {
          return getWasmTableEntry(index)(a1, a2, a3);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_iiiii(index, a1, a2, a3, a4) {
        var sp = stackSave();
        try {
          return getWasmTableEntry(index)(a1, a2, a3, a4);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_iiiiiii(index, a1, a2, a3, a4, a5, a6) {
        var sp = stackSave();
        try {
          return getWasmTableEntry(index)(a1, a2, a3, a4, a5, a6);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_viiii(index, a1, a2, a3, a4) {
        var sp = stackSave();
        try {
          getWasmTableEntry(index)(a1, a2, a3, a4);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_viiiiii(index, a1, a2, a3, a4, a5, a6) {
        var sp = stackSave();
        try {
          getWasmTableEntry(index)(a1, a2, a3, a4, a5, a6);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_vii(index, a1, a2) {
        var sp = stackSave();
        try {
          getWasmTableEntry(index)(a1, a2);
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function invoke_v(index) {
        var sp = stackSave();
        try {
          getWasmTableEntry(index)();
        } catch (e) {
          stackRestore(sp);
          if (e !== e + 0) throw e;
          _setThrew(1, 0);
        }
      }
      function run() {
        if (runDependencies > 0) {
          dependenciesFulfilled = run;
          return;
        }
        preRun();
        if (runDependencies > 0) {
          dependenciesFulfilled = run;
          return;
        }
        function doRun() {
          Module["calledRun"] = true;
          if (ABORT) return;
          initRuntime();
          readyPromiseResolve(Module);
          postRun();
        }
        {
          doRun();
        }
      }
      function preInit() {
      }
      preInit();
      run();
      moduleRtn = readyPromise;
      return moduleRtn;
    });
  })();
  var _mod = null;
  async function initialize(opts) {
    if (!_mod) _mod = await createModule(opts || {});
    return _mod;
  }
  async function decode_bc1(...a) {
    await initialize();
    return _mod.decode_bc1(...a);
  }
  async function decode_bc3(...a) {
    await initialize();
    return _mod.decode_bc3(...a);
  }
  async function decode_bc4(...a) {
    await initialize();
    return _mod.decode_bc4(...a);
  }
  async function decode_bc5(...a) {
    await initialize();
    return _mod.decode_bc5(...a);
  }
  async function decode_bc6(...a) {
    await initialize();
    return _mod.decode_bc6(...a);
  }
  async function decode_bc7(...a) {
    await initialize();
    return _mod.decode_bc7(...a);
  }
  async function decode_pvrtc(...a) {
    await initialize();
    return _mod.decode_pvrtc(...a);
  }
  async function decode_etc1(...a) {
    await initialize();
    return _mod.decode_etc1(...a);
  }
  async function decode_etc2(...a) {
    await initialize();
    return _mod.decode_etc2(...a);
  }
  async function decode_etc2a1(...a) {
    await initialize();
    return _mod.decode_etc2a1(...a);
  }
  async function decode_etc2a8(...a) {
    await initialize();
    return _mod.decode_etc2a8(...a);
  }
  async function decode_eacr(...a) {
    await initialize();
    return _mod.decode_eacr(...a);
  }
  async function decode_eacr_signed(...a) {
    await initialize();
    return _mod.decode_eacr_signed(...a);
  }
  async function decode_eacrg(...a) {
    await initialize();
    return _mod.decode_eacrg(...a);
  }
  async function decode_eacrg_signed(...a) {
    await initialize();
    return _mod.decode_eacrg_signed(...a);
  }
  async function decode_atc_rgb4(...a) {
    await initialize();
    return _mod.decode_atc_rgb4(...a);
  }
  async function decode_atc_rgba8(...a) {
    await initialize();
    return _mod.decode_atc_rgba8(...a);
  }
  async function decode_astc(...a) {
    await initialize();
    return _mod.decode_astc(...a);
  }
  async function unpack_crunch(...a) {
    await initialize();
    return _mod.unpack_crunch(...a);
  }
  async function unpack_unity_crunch(...a) {
    await initialize();
    return _mod.unpack_unity_crunch(...a);
  }

  // node_modules/unity-asset-reader-texture/dist/index.mjs
  var BYTES_PER_PIXEL = /* @__PURE__ */ new Map([
    [TextureFormat.Alpha8, 1],
    [TextureFormat.ARGB4444, 2],
    [TextureFormat.RGB24, 3],
    [TextureFormat.RGBA32, 4],
    [TextureFormat.ARGB32, 4],
    [TextureFormat.RGB565, 2],
    [TextureFormat.R16, 2],
    [TextureFormat.RGBA4444, 2],
    [TextureFormat.BGRA32, 4],
    [TextureFormat.RHalf, 2],
    [TextureFormat.RGHalf, 4],
    [TextureFormat.RGBAHalf, 8],
    [TextureFormat.RFloat, 4],
    [TextureFormat.RGFloat, 8],
    [TextureFormat.RGBAFloat, 16],
    [TextureFormat.YUY2, 2],
    // 4 bytes per two pixels
    [TextureFormat.RGB9e5Float, 4],
    [TextureFormat.R8, 1],
    [TextureFormat.RG16, 2],
    [TextureFormat.RG32, 4],
    [TextureFormat.RGB48, 6],
    [TextureFormat.RGBA64, 8]
  ]);
  function convertPlain(data, width, height, format) {
    const bpp = BYTES_PER_PIXEL.get(format);
    if (bpp === void 0) {
      throw new UnsupportedError("texture format", format, "not a plain format");
    }
    if (!Number.isInteger(width) || width < 0 || !Number.isInteger(height) || height < 0) {
      throw new CorruptError(`texture size ${width} x ${height} is not a non-negative integer size`);
    }
    if (format === TextureFormat.YUY2 && width % 2 !== 0) {
      throw new UnsupportedError("YUY2 texture width", width, "YUY2 packs pixels in pairs");
    }
    const pixels = width * height;
    const need = pixels * bpp;
    if (data.length < need) {
      throw new CorruptError(`format ${format} image data is ${data.length} bytes, ${width} x ${height} needs ${need}`);
    }
    const out = new Uint8Array(pixels * 4);
    const view2 = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const u162 = (i2) => view2.getUint16(i2, true);
    const f322 = (i2) => view2.getFloat32(i2, true);
    const half = (i2) => halfToFloat2(view2.getUint16(i2, true));
    switch (format) {
      case TextureFormat.Alpha8:
        for (let i2 = 0; i2 < pixels; i2++) {
          out[i2 * 4] = out[i2 * 4 + 1] = out[i2 * 4 + 2] = 255;
          out[i2 * 4 + 3] = data[i2];
        }
        break;
      case TextureFormat.ARGB4444:
        for (let i2 = 0; i2 < pixels; i2++) {
          const p = u162(i2 * 2);
          put(out, i2, nibble(p >> 8), nibble(p >> 4), nibble(p), nibble(p >> 12));
        }
        break;
      case TextureFormat.RGB24:
        for (let i2 = 0; i2 < pixels; i2++) {
          put(out, i2, data[i2 * 3], data[i2 * 3 + 1], data[i2 * 3 + 2], 255);
        }
        break;
      case TextureFormat.RGBA32:
        out.set(data.subarray(0, need));
        break;
      case TextureFormat.ARGB32:
        for (let i2 = 0; i2 < pixels; i2++) {
          put(out, i2, data[i2 * 4 + 1], data[i2 * 4 + 2], data[i2 * 4 + 3], data[i2 * 4]);
        }
        break;
      case TextureFormat.RGB565:
        for (let i2 = 0; i2 < pixels; i2++) {
          const p = u162(i2 * 2);
          put(out, i2, p >> 8 & 248 | p >> 13, p >> 3 & 252 | p >> 9 & 3, p << 3 & 248 | p >> 2 & 7, 255);
        }
        break;
      case TextureFormat.R16:
        for (let i2 = 0; i2 < pixels; i2++)
          put(out, i2, downscale16(u162(i2 * 2)), 0, 0, 255);
        break;
      case TextureFormat.R8:
        for (let i2 = 0; i2 < pixels; i2++)
          put(out, i2, data[i2], 0, 0, 255);
        break;
      case TextureFormat.RG16:
        for (let i2 = 0; i2 < pixels; i2++) {
          put(out, i2, data[i2 * 2], data[i2 * 2 + 1], 0, 255);
        }
        break;
      case TextureFormat.RG32:
      case TextureFormat.RGB48:
      case TextureFormat.RGBA64:
        for (let i2 = 0; i2 < pixels; i2++) {
          const o = i2 * bpp;
          put(out, i2, downscale16(u162(o)), downscale16(u162(o + 2)), bpp >= 6 ? downscale16(u162(o + 4)) : 0, bpp === 8 ? downscale16(u162(o + 6)) : 255);
        }
        break;
      case TextureFormat.RGBA4444:
        for (let i2 = 0; i2 < pixels; i2++) {
          const p = u162(i2 * 2);
          put(out, i2, nibble(p >> 12), nibble(p >> 8), nibble(p >> 4), nibble(p));
        }
        break;
      case TextureFormat.BGRA32:
        for (let i2 = 0; i2 < pixels; i2++) {
          put(out, i2, data[i2 * 4 + 2], data[i2 * 4 + 1], data[i2 * 4], data[i2 * 4 + 3]);
        }
        break;
      case TextureFormat.RHalf:
        for (let i2 = 0; i2 < pixels; i2++)
          put(out, i2, unorm(half(i2 * 2)), 0, 0, 255);
        break;
      case TextureFormat.RGHalf:
        for (let i2 = 0; i2 < pixels; i2++) {
          put(out, i2, unorm(half(i2 * 4)), unorm(half(i2 * 4 + 2)), 0, 255);
        }
        break;
      case TextureFormat.RGBAHalf:
        for (let i2 = 0; i2 < pixels; i2++) {
          const o = i2 * 8;
          put(out, i2, unorm(half(o)), unorm(half(o + 2)), unorm(half(o + 4)), unorm(half(o + 6)));
        }
        break;
      case TextureFormat.RFloat:
        for (let i2 = 0; i2 < pixels; i2++)
          put(out, i2, unorm(f322(i2 * 4)), 0, 0, 255);
        break;
      case TextureFormat.RGFloat:
        for (let i2 = 0; i2 < pixels; i2++) {
          put(out, i2, unorm(f322(i2 * 8)), unorm(f322(i2 * 8 + 4)), 0, 255);
        }
        break;
      case TextureFormat.RGBAFloat:
        for (let i2 = 0; i2 < pixels; i2++) {
          const o = i2 * 16;
          put(out, i2, unorm(f322(o)), unorm(f322(o + 4)), unorm(f322(o + 8)), unorm(f322(o + 12)));
        }
        break;
      case TextureFormat.YUY2:
        for (let i2 = 0; i2 < pixels; i2 += 2) {
          const y0 = data[i2 * 2] - 16;
          const d = data[i2 * 2 + 1] - 128;
          const y1 = data[i2 * 2 + 2] - 16;
          const e = data[i2 * 2 + 3] - 128;
          yuv(out, i2, y0, d, e);
          yuv(out, i2 + 1, y1, d, e);
        }
        break;
      case TextureFormat.RGB9e5Float:
        for (let i2 = 0; i2 < pixels; i2++) {
          const n = view2.getUint32(i2 * 4, true);
          const scale = 2 ** ((n >>> 27) - 24);
          const channel = (shift) => roundByte((n >>> shift & 511) * scale * 255);
          put(out, i2, channel(0), channel(9), channel(18), 255);
        }
        break;
    }
    return { data: out, width, height };
  }
  function put(out, i2, r, g, b, a) {
    out[i2 * 4] = r;
    out[i2 * 4 + 1] = g;
    out[i2 * 4 + 2] = b;
    out[i2 * 4 + 3] = a;
  }
  function nibble(v) {
    return (v & 15) * 17;
  }
  function downscale16(c) {
    return c * 255 + 32895 >> 16;
  }
  function yuv(out, i2, c, d, e) {
    put(out, i2, clamp(298 * c + 409 * e + 128 >> 8), clamp(298 * c - 100 * d - 208 * e + 128 >> 8), clamp(298 * c + 516 * d + 128 >> 8), 255);
  }
  function clamp(x2) {
    return x2 < 0 ? 0 : x2 > 255 ? 255 : x2;
  }
  function unorm(v) {
    return roundByte(Math.fround(v * 255));
  }
  function roundByte(v) {
    if (!(v > 0))
      return 0;
    if (v >= 255)
      return 255;
    const r = Math.round(v);
    return r - v === 0.5 && r % 2 === 1 ? r - 1 : r;
  }
  function halfToFloat2(h) {
    const sign = h & 32768 ? -1 : 1;
    const exponent = h >> 10 & 31;
    const mantissa = h & 1023;
    if (exponent === 0)
      return sign * mantissa * 2 ** -24;
    if (exponent === 31)
      return mantissa ? NaN : sign * Infinity;
    return sign * (1024 + mantissa) * 2 ** (exponent - 25);
  }
  var F = TextureFormat;
  var XBOX360_SWAPPED = /* @__PURE__ */ new Set([F.ARGB4444, F.RGB565, F.DXT1, F.DXT5]);
  function xbox360Swap(data, platform, format) {
    if (platform !== BuildTarget.XBOX360 || !XBOX360_SWAPPED.has(format))
      return data;
    const out = new Uint8Array(data.length);
    for (let i2 = 0; i2 + 1 < data.length; i2 += 2) {
      out[i2] = data[i2 + 1];
      out[i2 + 1] = data[i2];
    }
    if (data.length % 2 === 1)
      out[data.length - 1] = data[data.length - 1];
    return out;
  }
  var PLAYSTATION = /* @__PURE__ */ new Map([
    [BuildTarget.PS4, "PS4"],
    [BuildTarget.PS5, "PS5"]
  ]);
  function refuseTiledPlatform(platform) {
    const name = PLAYSTATION.get(platform);
    if (name !== void 0) {
      throw new UnsupportedError("texture platform", platform, `${name} textures may be tiled, and detiling them is not supported yet (#130)`);
    }
  }
  var SWITCH_TEXEL = /* @__PURE__ */ new Map([
    [F.Alpha8, [16, 1]],
    [F.ARGB4444, [8, 1]],
    [F.RGBA32, [4, 1]],
    [F.ARGB32, [4, 1]],
    [F.ARGBFloat, [1, 1]],
    [F.RGB565, [8, 1]],
    [F.R16, [8, 1]],
    [F.DXT1, [8, 4]],
    [F.DXT5, [4, 4]],
    [F.RGBA4444, [8, 1]],
    [F.BGRA32, [4, 1]],
    [F.BC6H, [4, 4]],
    [F.BC7, [4, 4]],
    [F.BC4, [8, 4]],
    [F.BC5, [4, 4]],
    [F.ASTC_RGB_4x4, [4, 4]],
    [F.ASTC_RGB_5x5, [5, 5]],
    [F.ASTC_RGB_6x6, [6, 6]],
    [F.ASTC_RGB_8x8, [8, 8]],
    [F.ASTC_RGB_10x10, [10, 10]],
    [F.ASTC_RGB_12x12, [12, 12]],
    [F.ASTC_RGBA_4x4, [4, 4]],
    [F.ASTC_RGBA_5x5, [5, 5]],
    [F.ASTC_RGBA_6x6, [6, 6]],
    [F.ASTC_RGBA_8x8, [8, 8]],
    [F.ASTC_RGBA_10x10, [10, 10]],
    [F.ASTC_RGBA_12x12, [12, 12]],
    [F.RG16, [8, 1]],
    [F.R8, [16, 1]]
  ]);
  var GOB_WIDTH = 4;
  var GOB_HEIGHT = 8;
  var GOB_MAP = Array.from({ length: 32 }, (_, v) => [
    v >> 3 & 2 | v >> 1 & 1,
    v >> 1 & 6 | v & 1
  ]);
  function switchLayout(platform, blob, format, width, height) {
    if (platform !== BuildTarget.Switch || blob === void 0 || blob.length < 12)
      return void 0;
    const log2 = new DataView(blob.buffer, blob.byteOffset, blob.byteLength).getUint32(8, true);
    if (log2 === 0)
      return void 0;
    if (log2 > 5) {
      throw new UnsupportedError("Switch GOBs per block (log2)", log2, "the Tegra block-linear layout has 1 to 32 GOBs per block");
    }
    const stored = format === F.RGB24 ? F.RGBA32 : format === F.BGR24 ? F.BGRA32 : format;
    const texel = SWITCH_TEXEL.get(stored);
    if (texel === void 0) {
      throw new UnsupportedError("Switch-swizzled texture format", format, "no known texel layout");
    }
    const [texelWidth, texelHeight] = texel;
    const gobsPerBlock = 2 ** log2;
    const across = texelWidth * GOB_WIDTH;
    const down = texelHeight * GOB_HEIGHT * gobsPerBlock;
    return {
      format: stored,
      texelWidth,
      texelHeight,
      gobsPerBlock,
      paddedWidth: Math.ceil(width / across) * across,
      paddedHeight: Math.ceil(height / down) * down
    };
  }
  function deswizzle(data, layout) {
    const { texelWidth, texelHeight, gobsPerBlock, paddedWidth, paddedHeight } = layout;
    const texelsAcross = paddedWidth / texelWidth;
    const texelsDown = paddedHeight / texelHeight;
    const size = texelsAcross * texelsDown * 16;
    if (data.length < size) {
      throw new CorruptError(`Switch-swizzled format ${layout.format} image data is ${data.length} bytes, its ${paddedWidth} x ${paddedHeight} padded level needs ${size}`);
    }
    const out = new Uint8Array(size);
    const gobsAcross = texelsAcross / GOB_WIDTH;
    const blocksDown = texelsDown / GOB_HEIGHT / gobsPerBlock;
    let src = 0;
    for (let block = 0; block < blocksDown; block++) {
      for (let gobX = 0; gobX < gobsAcross; gobX++) {
        for (let gob = 0; gob < gobsPerBlock; gob++) {
          const top = (block * gobsPerBlock + gob) * GOB_HEIGHT;
          for (const [x2, y] of GOB_MAP) {
            const dst = ((top + y) * texelsAcross + gobX * GOB_WIDTH + x2) * 16;
            out.set(data.subarray(src, src + 16), dst);
            src += 16;
          }
        }
      }
    }
    return out;
  }
  async function decodeTextureObject(reader, decodedTextures) {
    const cached = decodedTextures?.get(reader);
    if (cached)
      return cached;
    const image = await decodeTexture2D(reader.read());
    decodedTextures?.set(reader, image);
    return image;
  }
  var block4x4 = (decode2, blockBytes) => ({
    decode: decode2,
    blockWidth: 4,
    blockHeight: 4,
    blockBytes
  });
  var astc = (size) => ({
    decode: (data, width, height) => decode_astc(data, width, height, size, size),
    blockWidth: size,
    blockHeight: size,
    blockBytes: 16
  });
  var PVRTC_2BPP = {
    decode: (data, width, height) => decode_pvrtc(data, width, height, true),
    blockWidth: 8,
    blockHeight: 4,
    blockBytes: 8
  };
  var PVRTC_4BPP = {
    decode: (data, width, height) => decode_pvrtc(data, width, height, false),
    blockWidth: 4,
    blockHeight: 4,
    blockBytes: 8
  };
  var BLOCK = /* @__PURE__ */ new Map([
    [TextureFormat.DXT1, block4x4(decode_bc1, 8)],
    [TextureFormat.DXT5, block4x4(decode_bc3, 16)],
    [TextureFormat.BC4, block4x4(decode_bc4, 8)],
    [TextureFormat.BC5, block4x4(decode_bc5, 16)],
    [TextureFormat.BC6H, block4x4(decode_bc6, 16)],
    [TextureFormat.BC7, block4x4(decode_bc7, 16)],
    [TextureFormat.PVRTC_RGB2, PVRTC_2BPP],
    [TextureFormat.PVRTC_RGBA2, PVRTC_2BPP],
    [TextureFormat.PVRTC_RGB4, PVRTC_4BPP],
    [TextureFormat.PVRTC_RGBA4, PVRTC_4BPP],
    [TextureFormat.ETC_RGB4, block4x4(decode_etc1, 8)],
    [TextureFormat.ETC_RGB4_3DS, block4x4(decode_etc1, 8)],
    [TextureFormat.ATC_RGB4, block4x4(decode_atc_rgb4, 8)],
    [TextureFormat.ATC_RGBA8, block4x4(decode_atc_rgba8, 16)],
    [TextureFormat.EAC_R, block4x4(decode_eacr, 8)],
    [TextureFormat.EAC_R_SIGNED, block4x4(decode_eacr_signed, 8)],
    [TextureFormat.EAC_RG, block4x4(decode_eacrg, 16)],
    [TextureFormat.EAC_RG_SIGNED, block4x4(decode_eacrg_signed, 16)],
    [TextureFormat.ETC2_RGB, block4x4(decode_etc2, 8)],
    [TextureFormat.ETC2_RGBA1, block4x4(decode_etc2a1, 8)],
    [TextureFormat.ETC2_RGBA8, block4x4(decode_etc2a8, 16)],
    [TextureFormat.ETC_RGBA8_3DS, block4x4(decode_etc2a8, 16)],
    [TextureFormat.ASTC_RGB_4x4, astc(4)],
    [TextureFormat.ASTC_RGB_5x5, astc(5)],
    [TextureFormat.ASTC_RGB_6x6, astc(6)],
    [TextureFormat.ASTC_RGB_8x8, astc(8)],
    [TextureFormat.ASTC_RGB_10x10, astc(10)],
    [TextureFormat.ASTC_RGB_12x12, astc(12)],
    [TextureFormat.ASTC_RGBA_4x4, astc(4)],
    [TextureFormat.ASTC_RGBA_5x5, astc(5)],
    [TextureFormat.ASTC_RGBA_6x6, astc(6)],
    [TextureFormat.ASTC_RGBA_8x8, astc(8)],
    [TextureFormat.ASTC_RGBA_10x10, astc(10)],
    [TextureFormat.ASTC_RGBA_12x12, astc(12)],
    [TextureFormat.ASTC_HDR_4x4, astc(4)],
    [TextureFormat.ASTC_HDR_5x5, astc(5)],
    [TextureFormat.ASTC_HDR_6x6, astc(6)],
    [TextureFormat.ASTC_HDR_8x8, astc(8)],
    [TextureFormat.ASTC_HDR_10x10, astc(10)],
    [TextureFormat.ASTC_HDR_12x12, astc(12)]
  ]);
  var CRUNCHED = /* @__PURE__ */ new Map([
    [TextureFormat.DXT1Crunched, TextureFormat.DXT1],
    [TextureFormat.DXT5Crunched, TextureFormat.DXT5],
    [TextureFormat.ETC_RGB4Crunched, TextureFormat.ETC_RGB4],
    [TextureFormat.ETC2_RGBA8Crunched, TextureFormat.ETC2_RGBA8]
  ]);
  var FORMAT_NAMES = new Map(Object.entries(TextureFormat).map(([name, value]) => [value, name]));
  var NOT_INITIALIZED = "decodeTexture2D: the texture decoder is not initialized - call `await initTexture()` once before decoding";
  var initialized = false;
  async function initTexture(options) {
    await initialize(options);
    initialized = true;
  }
  var initializing;
  async function ensureTexture(options) {
    if (initialized)
      return;
    initializing ?? (initializing = initTexture(options).finally(() => {
      initializing = void 0;
    }));
    await initializing;
  }
  async function decodeTexture2D(texture2, options = {}) {
    checkInput(texture2);
    const { crunch, mip } = checkOptions(texture2.m_TextureFormat, options);
    if (!initialized)
      throw new Error(NOT_INITIALIZED);
    const { m_Width: width, m_Height: height, m_TextureFormat: format } = texture2;
    if (!Number.isInteger(width) || width < 0 || !Number.isInteger(height) || height < 0) {
      throw new CorruptError(`texture size ${width} x ${height} is not a non-negative integer size`);
    }
    const mipCount = mipCountOf(texture2);
    if (mip > 0 && mip >= mipCount) {
      throw new RangeError(`decodeTexture2D: options.mip is ${mip}, but the texture has ${mipCount} mip level${mipCount === 1 ? "" : "s"}`);
    }
    if (width === 0 || height === 0) {
      if (!BLOCK.has(CRUNCHED.get(format) ?? format))
        plain(texture2.imageData, width, height, format);
      return { data: new Uint8Array(0), width: side(width, mip), height: side(height, mip) };
    }
    const platform = texture2.platform ?? BuildTarget.UnknownPlatform;
    refuseTiledPlatform(platform);
    if (mip > 0)
      refuseLevel(format, platform);
    const data = xbox360Swap(texture2.imageData, platform, format);
    const layout = mip > 0 ? void 0 : switchLayout(platform, texture2.m_PlatformBlob, format, width, height);
    let image;
    if (mip > 0) {
      image = await decodeLevel(texture2, format, data, width, height, mip);
    } else if (layout === void 0) {
      image = await decodeLinear(texture2, crunch, format, data, width, height);
    } else {
      const { paddedWidth, paddedHeight } = layout;
      const linear = deswizzle(data, layout);
      const padded = await decodeLinear(texture2, crunch, layout.format, linear, paddedWidth, paddedHeight);
      image = crop$1(padded, width, height);
    }
    flipRows$1(image);
    return image;
  }
  async function decodeLinear(texture2, crunch, format, data, width, height) {
    const unpackedFormat = CRUNCHED.get(format);
    const codec = BLOCK.get(unpackedFormat ?? format);
    if (codec === void 0)
      return plain(data, width, height, format);
    const blocks = unpackedFormat === void 0 ? data : await unpack$1(texture2, crunch);
    const need = Math.ceil(width / codec.blockWidth) * Math.ceil(height / codec.blockHeight) * codec.blockBytes;
    if (blocks.length < need) {
      throw new CorruptError(`${describe(format)} image data${unpackedFormat === void 0 ? "" : " (unpacked)"} is ${blocks.length} bytes, ${width} x ${height} needs ${need}`);
    }
    const out = await codec.decode(blocks.subarray(0, need), width, height);
    if (out === null || out.length !== width * height * 4) {
      throw new CorruptError(`texture2ddecoder-wasm could not decode ${describe(format)} at ${width} x ${height} (${out === null ? "no output" : `${out.length} bytes out`})`);
    }
    for (let i2 = 0; i2 < out.length; i2 += 4) {
      const b = out[i2];
      out[i2] = out[i2 + 2];
      out[i2 + 2] = b;
    }
    return { data: out, width, height };
  }
  async function decodeLevel(texture2, format, data, width, height, mip) {
    let offset = 0;
    for (let n = 0; n < mip; n++)
      offset += levelLayout(format, width, height, n).bytes;
    const level = levelLayout(format, width, height, mip);
    const end = offset + level.bytes;
    if (data.length < end) {
      throw new CorruptError(`${describe(format)} image data is ${data.length} bytes, mip level ${mip} (${level.width} x ${level.height}) of ${width} x ${height} ends at byte ${end}`);
    }
    const stored = await decodeLinear(texture2, void 0, format, data.subarray(offset, end), level.storedWidth, level.storedHeight);
    return crop$1(stored, level.width, level.height);
  }
  function levelLayout(format, width, height, n) {
    const w = side(width, n);
    const h = side(height, n);
    const codec = BLOCK.get(format);
    if (codec === void 0) {
      const bpp = BYTES_PER_PIXEL.get(format);
      if (bpp === void 0)
        throw noDecoder(format);
      return { width: w, height: h, storedWidth: w, storedHeight: h, bytes: w * h * bpp };
    }
    const pvrtc = codec === PVRTC_2BPP || codec === PVRTC_4BPP;
    const storedWidth = pvrtc ? Math.max(w, 2 * codec.blockWidth) : w;
    const storedHeight = pvrtc ? Math.max(h, 2 * codec.blockHeight) : h;
    const bytes = Math.ceil(storedWidth / codec.blockWidth) * Math.ceil(storedHeight / codec.blockHeight) * codec.blockBytes;
    return { width: w, height: h, storedWidth, storedHeight, bytes };
  }
  function side(size, n) {
    return size === 0 ? 0 : Math.max(1, Math.floor(size / 2 ** n));
  }
  function mipCountOf(texture2) {
    if (typeof texture2.m_MipCount === "number")
      return texture2.m_MipCount;
    return texture2.m_MipMap === true ? Math.floor(Math.log2(Math.max(texture2.m_Width, texture2.m_Height, 1))) + 1 : 1;
  }
  function refuseLevel(format, platform) {
    if (CRUNCHED.has(format)) {
      throw new UnsupportedError("texture format", format, `${describe(format)}: only mip level 0 unpacks, the Crunch decoder has no other level`);
    }
    if (platform === BuildTarget.Switch || platform === BuildTarget.XBOX360) {
      throw new UnsupportedError("texture platform", platform, `mip levels past the first of a ${platform === BuildTarget.Switch ? "Switch" : "Xbox 360"} texture: no upstream reads their console layout`);
    }
  }
  function crop$1(image, width, height) {
    if (image.width === width && image.height === height)
      return image;
    const out = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      const from = y * image.width * 4;
      out.set(image.data.subarray(from, from + width * 4), y * width * 4);
    }
    return { data: out, width, height };
  }
  function flipRows$1({ data, width, height }) {
    const stride = width * 4;
    const row = new Uint8Array(stride);
    for (let top = 0, bottom = height - 1; top < bottom; top++, bottom--) {
      const a = top * stride;
      const b = bottom * stride;
      row.set(data.subarray(a, a + stride));
      data.copyWithin(a, b, b + stride);
      data.set(row, b);
    }
  }
  function checkInput(texture2) {
    if (typeof texture2 !== "object" || texture2 === null) {
      throw new TypeError(`decodeTexture2D: expected a Texture2D object, got ${texture2}`);
    }
    const input = texture2;
    const problems = ["m_Width", "m_Height", "m_TextureFormat"].filter((key) => typeof input[key] !== "number").map((key) => `${key} must be a number (${got(input[key])})`);
    if (!(input.imageData instanceof Uint8Array)) {
      problems.push(`imageData must be a Uint8Array (${got(input.imageData)})`);
    }
    if (input.platform !== void 0 && typeof input.platform !== "number") {
      problems.push(`platform must be a number (${got(input.platform)})`);
    }
    if (input.m_PlatformBlob !== void 0 && !(input.m_PlatformBlob instanceof Uint8Array)) {
      problems.push(`m_PlatformBlob must be a Uint8Array (${got(input.m_PlatformBlob)})`);
    }
    if (problems.length > 0) {
      throw new TypeError(`decodeTexture2D: not a Texture2D with image data: ${problems.join(", ")}`);
    }
  }
  function checkOptions(format, options) {
    if (typeof options !== "object" || options === null) {
      throw new TypeError(`decodeTexture2D: options must be an object (${got(options)})`);
    }
    const { crunch, mip = 0 } = options;
    if (typeof mip !== "number") {
      throw new TypeError(`decodeTexture2D: options.mip must be a number (${got(mip)})`);
    }
    if (!Number.isInteger(mip) || mip < 0) {
      throw new RangeError(`decodeTexture2D: options.mip must be a whole number from 0 (${mip})`);
    }
    if (crunch === void 0)
      return { crunch: void 0, mip };
    if (crunch !== "unity" && crunch !== "original") {
      throw new TypeError(`decodeTexture2D: options.crunch must be "unity" or "original" (${typeof crunch === "string" ? JSON.stringify(crunch) : got(crunch)})`);
    }
    if (crunch === "original" && UNITY_ONLY_CRUNCH.has(format)) {
      throw new UnsupportedError("texture format", format, `${describe(format)} exists only in Unity's Crunch, not the original one options.crunch names`);
    }
    return { crunch, mip };
  }
  function got(value) {
    if (value === void 0 || value === null)
      return "missing";
    if (typeof value !== "object")
      return typeof value;
    return value.constructor?.name ?? "object";
  }
  function plain(data, width, height, format) {
    try {
      return convertPlain(data, width, height, format);
    } catch (error) {
      if (error instanceof UnsupportedError && error.kind === "texture format")
        throw noDecoder(format);
      throw error;
    }
  }
  function noDecoder(format) {
    const name = FORMAT_NAMES.get(format) ?? "unknown";
    return new UnsupportedError("texture format", format, `${name}: no decoder for it`);
  }
  async function unpack$1(texture2, crunch) {
    const format = texture2.m_TextureFormat;
    const unity = crunch === void 0 ? UNITY_ONLY_CRUNCH.has(format) || // Unity 2017.3+, see decodeTexture2D.
    texture2.m_DownscaleFallback !== void 0 || texture2.m_IsAlphaChannelOptional !== void 0 : crunch === "unity";
    const out = await (unity ? unpack_unity_crunch : unpack_crunch)(texture2.imageData);
    if (out === null) {
      throw new CorruptError(`${describe(format)} image data (${texture2.imageData.length} bytes) does not unpack as ${unity ? "Unity's" : "the original (pre-2017.3)"} Crunch`);
    }
    return out;
  }
  var UNITY_ONLY_CRUNCH = /* @__PURE__ */ new Set([
    TextureFormat.ETC_RGB4Crunched,
    TextureFormat.ETC2_RGBA8Crunched
  ]);
  function describe(format) {
    const name = FORMAT_NAMES.get(format);
    return name === void 0 ? String(format) : `${name} (${format})`;
  }
  var f32$1 = Math.fround;
  var EPSILON2 = 1e-8;
  function resizeCrop(image, toWidth, toHeight, x2, y, width, height) {
    const columns = kernels(image.width, toWidth, x2, width);
    const rows = kernels(image.height, toHeight, y, height);
    const first = Math.min(...rows.map((k) => k.start));
    const last = Math.max(...rows.map((k) => k.start + k.weights.length));
    const stride = width * 4;
    const pass = new Float32Array((last - first) * stride);
    for (let row = first; row < last; row++) {
      const source = premultiplied(image, image.height - 1 - row);
      const at = (row - first) * stride;
      for (let col = 0; col < width; col++) {
        const { start, weights } = columns[col];
        convolve(source, start * 4, 4, weights, pass, at + col * 4);
      }
    }
    const out = new Uint8Array(width * height * 4);
    const sum = new Float32Array(4);
    for (let row = 0; row < height; row++) {
      const { start, weights } = rows[row];
      for (let col = 0; col < width; col++) {
        convolve(pass, (start - first) * stride + col * 4, stride, weights, sum, 0);
        const alpha = sum[3];
        const at = (row * width + col) * 4;
        for (let c = 0; c < 3; c++)
          out[at + c] = toByte(f32$1(sum[c] / alpha));
        out[at + 3] = toByte(alpha);
      }
    }
    return { data: out, width, height };
  }
  function premultiplied({ data, width }, row) {
    const out = new Float32Array(width * 4);
    const from = row * width * 4;
    for (let at = 0; at < out.length; at += 4) {
      const alpha = f32$1(data[from + at + 3] / 255);
      for (let c = 0; c < 3; c++)
        out[at + c] = f32$1(f32$1(data[from + at + c] / 255) * alpha);
      out[at + 3] = alpha;
    }
    return out;
  }
  function convolve(values, from, stride, weights, out, to) {
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let k = 0, at = from + c; k < weights.length; k++, at += stride) {
        sum = f32$1(sum + f32$1(values[at] * weights[k]));
      }
      out[to + c] = sum;
    }
  }
  function toByte(value) {
    const half = f32$1(f32$1(value * 255) + 0.5);
    if (!(half > 0))
      return 0;
    return half >= 255 ? 255 : Math.trunc(half);
  }
  function roundHalfEven(value) {
    const up = Math.round(value);
    return up - value === 0.5 && up % 2 !== 0 ? up - 1 : up;
  }
  function ceilTolerant(value) {
    const nearest = roundHalfEven(value);
    return Math.abs(value - nearest) < EPSILON2 ? nearest : Math.ceil(value);
  }
  function floorTolerant(value) {
    const nearest = roundHalfEven(value);
    return Math.abs(value - nearest) < EPSILON2 ? nearest : Math.floor(value);
  }
  function bicubic(distance) {
    const x2 = Math.abs(distance);
    if (x2 <= 1)
      return f32$1(f32$1(f32$1(f32$1(f32$1(1.5 * x2) - 2.5) * x2) * x2) + 1);
    if (x2 < 2)
      return f32$1(f32$1(f32$1(f32$1(f32$1(f32$1(-0.5 * x2) + 2.5) * x2) - 4) * x2) + 2);
    return 0;
  }
  function kernels(from, to, first, count2) {
    const ratio = from / to;
    const scale = Math.max(ratio, 1);
    const radius = ceilTolerant(scale * 2);
    const out = [];
    for (let i2 = first; i2 < first + count2; i2++) {
      const c = (i2 + 0.5) * ratio - 0.5;
      const start = Math.max(ceilTolerant(c - radius), 0);
      const end = Math.min(floorTolerant(c + radius), from - 1);
      const values = [];
      let sum = 0;
      for (let j = start; j <= end; j++) {
        const value = bicubic(f32$1((j - c) / scale));
        sum += value;
        values.push(value);
      }
      out.push({ start, weights: Float32Array.from(values, (v) => sum > 0 ? v / sum : v) });
    }
    return out;
  }
  function isPacked(sprite) {
    return sprite?.type === "PackedSprite";
  }
  async function decodeSprite(sprite, env, options = {}) {
    const source = locateSprite(sprite, env, options.preferMasterAtlas === true);
    let image = await decodeTextureObject(source.texture, options.decodedTextures);
    if (source.alphaTexture) {
      const alpha = await decodeTextureObject(source.alphaTexture, options.decodedTextures);
      image = mergeAlpha(image, alpha, source.what);
    }
    const tight = options.tightMesh === true;
    return cutSprite(image, source.sprite, source.rect, source.version, tight);
  }
  function locateSprite(obj, env, preferMasterAtlas = false) {
    if (isPacked(obj))
      return locatePacked(obj, env);
    if (obj?.type !== ClassID.Sprite) {
      throw new TypeError(`decodeSprite: expected the ObjectReader of a Sprite (class ${ClassID.Sprite}) or a PackedSprite, got ${obj?.type === void 0 ? String(obj) : `class ${obj.type}`}`);
    }
    const sprite = obj.read();
    const what = `sprite "${sprite.m_Name}" (path id ${obj.pathId})`;
    const { version } = obj;
    const atlasPointer = sprite.m_SpriteAtlas;
    const atlas = atlasPointer ? env.resolve(atlasPointer, obj) : void 0;
    if (atlasPointer && atlas?.status === "found") {
      const ownAtlas = resolveOrThrow(env, atlasPointer, obj, `${what}'s atlas`, ClassID.SpriteAtlas);
      const atlasObj = preferMasterAtlas && ownAtlas.read().m_IsVariant && masterAtlases(env).get(obj) || ownAtlas;
      const data = atlasObj.read();
      if (!data.m_PackedSprites) {
        throw new UnsupportedError("Unity version", atlasObj.unityVersion, `${what}: a Sprite object packed into a 6000.6 SpriteAtlas is not supported; the atlas' own packed sprites are (packedSprites)`);
      }
      const key = sprite.m_RenderDataKey;
      const entry = key && data.m_RenderDataMap.find(([k]) => sameKey(k, key))?.[1];
      if (!entry) {
        throw new CorruptError(`${what}: its atlas "${data.m_Name}" (path id ${atlasObj.pathId}) has no render data for its m_RenderDataKey`);
      }
      const texture3 = findTexture(env, entry.texture, atlasObj, `${what}'s atlas texture`);
      const alphaTexture2 = findAlphaTexture(env, entry.alphaTexture, atlasObj, `${what}'s atlas alpha texture`);
      return { sprite, rect: entry, texture: texture3, alphaTexture: alphaTexture2, atlas: data, version, what };
    }
    const rd = sprite.m_RD;
    if (rd.texture.m_PathID === 0n && atlasPointer && atlas && atlas.status !== "null") {
      resolveOrThrow(env, atlasPointer, obj, `${what}'s atlas, which holds its texture,`);
    }
    const texture2 = findTexture(env, rd.texture, obj, `${what}'s texture`);
    const alphaTexture = findAlphaTexture(env, rd.alphaTexture, obj, `${what}'s alpha texture`);
    return { sprite, rect: rd, texture: texture2, alphaTexture, atlas: void 0, version, what };
  }
  function locatePacked(packed, env) {
    const atlasObj = packed.atlas.reader;
    if (atlasObj.type !== ClassID.SpriteAtlas) {
      throw new CorruptError(`a PackedSprite's atlas (path id ${atlasObj.pathId}) is class ${atlasObj.type}, not ${ClassID.SpriteAtlas}`);
    }
    const data = atlasObj.read();
    const what = `packed sprite "${packed.name}" of atlas "${data.m_Name}" (path id ${atlasObj.pathId})`;
    const entry = data.m_RenderDataMap[packed.index]?.[1];
    const instance = entry?.["*spriteInstanceData"];
    if (!entry || !instance) {
      throw new CorruptError(`${what}: the atlas has no packed sprite at renderDataMap index ${packed.index} (${data.m_RenderDataMap.length} entries)`);
    }
    const sprite = {
      m_Name: instance.spriteName,
      m_Rect: instance.rect,
      m_Pivot: instance.pivot,
      m_Border: instance.border,
      m_PixelsToUnits: instance.pixelsToUnits,
      m_RD: {
        m_SubMeshes: instance.m_SubMeshes,
        m_IndexBuffer: instance.m_IndexBuffer,
        m_VertexData: instance.m_VertexData,
        m_IndexFormat: instance.m_IndexFormat
      }
    };
    const texture2 = findTexture(env, entry.texture, atlasObj, `${what}'s texture`);
    const alphaWhat = `${what}'s alpha texture`;
    const alphaTexture = findAlphaTexture(env, entry.alphaTexture, atlasObj, alphaWhat);
    const { version } = atlasObj;
    return { sprite, rect: entry, texture: texture2, alphaTexture, atlas: data, version, what };
  }
  var masterAtlasesByEnv = /* @__PURE__ */ new WeakMap();
  function masterAtlases(env) {
    let moved = masterAtlasesByEnv.get(env);
    if (moved)
      return moved;
    moved = /* @__PURE__ */ new Map();
    const isVariant = /* @__PURE__ */ new Map();
    const variant = (atlas) => {
      let v = isVariant.get(atlas);
      if (v === void 0)
        isVariant.set(atlas, v = atlas.read().m_IsVariant);
      return v;
    };
    for (const atlas of env.objects) {
      if (atlas.type !== ClassID.SpriteAtlas)
        continue;
      const data = atlas.read();
      if (!data.m_PackedSprites || data.m_RenderDataMap.length === 0)
        continue;
      for (const pointer of data.m_PackedSprites) {
        const found = env.resolve(pointer, atlas);
        if (found.status !== "found" || found.object.type !== ClassID.Sprite)
          continue;
        const sprite = found.object;
        let current = moved.get(sprite);
        if (!current) {
          const own = sprite.read().m_SpriteAtlas;
          const resolved = own && env.resolve(own, sprite);
          if (resolved?.status !== "found" || resolved.object.type !== ClassID.SpriteAtlas)
            continue;
          current = resolved.object;
        }
        if (variant(current))
          moved.set(sprite, atlas);
      }
    }
    masterAtlasesByEnv.set(env, moved);
    return moved;
  }
  function findTexture(env, pointer, from, what) {
    return resolveOrThrow(env, pointer, from, what, ClassID.Texture2D);
  }
  function findAlphaTexture(env, pointer, from, what) {
    return pointer && pointer.m_PathID !== 0n ? findTexture(env, pointer, from, what) : void 0;
  }
  function mergeAlpha(image, alpha, what) {
    const { width, height } = image;
    if (alpha.width !== width || alpha.height !== height) {
      throw new UnsupportedError("sprite alpha texture size", `${alpha.width} x ${alpha.height}`, `${what}'s texture is ${width} x ${height}; its alpha texture is merged pixel for pixel, and resampling it is not implemented`);
    }
    const data = new Uint8Array(image.data);
    for (let i2 = 3; i2 < data.length; i2 += 4)
      data[i2] = alpha.data[i2 - 3];
    return { data, width, height };
  }
  function sameKey(a, b) {
    const [guidA, idA] = a;
    const [guidB, idB] = b;
    if (idA !== idB)
      return false;
    for (let i2 = 0; i2 < 4; i2++)
      if (guidA[`data[${i2}]`] !== guidB[`data[${i2}]`])
        return false;
    return true;
  }
  var f32 = Math.fround;
  function cutSprite(image, sprite, rect, version, tightMesh) {
    const { textureRect: tr, settingsRaw } = rect;
    const size = scaledSize(rect, image.width, image.height);
    const { x: x2, y, width, height } = cutRect(tr, size.width, size.height);
    let out = size.width === image.width && size.height === image.height ? crop(image, x2, y, width, height) : resizeCrop(image, size.width, size.height, x2, y, width, height);
    if ((settingsRaw & 1) === 1)
      out = unpack(out, settingsRaw >> 2 & 15);
    if (tightMesh && (settingsRaw >> 1 & 1) === 0) {
      const mask = meshMask(sprite, rect, version, out.width, out.height);
      for (let i2 = 0; i2 < mask.length; i2++) {
        if (mask[i2] === 0 || out.data[i2 * 4 + 3] === 0)
          out.data.fill(0, i2 * 4, i2 * 4 + 4);
      }
    }
    return flipRows(out);
  }
  function spriteSize(rect, textureWidth, textureHeight) {
    const scaled = scaledSize(rect, textureWidth, textureHeight);
    const { width, height } = cutRect(rect.textureRect, scaled.width, scaled.height);
    const packed = (rect.settingsRaw & 1) === 1;
    const turned = packed && (rect.settingsRaw >> 2 & 15) === SpritePackingRotation.Rotate90;
    return turned ? { width: height, height: width } : { width, height };
  }
  function scaledSize(rect, width, height) {
    const multiplier = rect.downscaleMultiplier ?? 0;
    if (!(multiplier > 0) || multiplier === 1)
      return { width, height };
    const scaled = {
      width: Math.trunc(f32(width / multiplier)),
      height: Math.trunc(f32(height / multiplier))
    };
    const { width: w, height: h } = scaled;
    if (!(w >= 1 && h >= 1 && Math.max(w, h) < 2 ** 31)) {
      throw new CorruptError(`sprite downscaleMultiplier ${multiplier} resizes its ${width} x ${height} texture to ${w} x ${h}`);
    }
    return scaled;
  }
  function cutRect(tr, textureWidth, textureHeight) {
    const x2 = Math.floor(tr.x);
    const y = Math.floor(tr.y);
    const right = Math.min(Math.ceil(f32(tr.x + tr.width)), textureWidth);
    const top = Math.min(Math.ceil(f32(tr.y + tr.height)), textureHeight);
    const width = right - x2;
    const height = top - y;
    if (!(x2 >= 0 && y >= 0 && width > 0 && height > 0)) {
      throw new CorruptError(`sprite textureRect (${tr.x}, ${tr.y}) ${tr.width} x ${tr.height} does not lie in its ${textureWidth} x ${textureHeight} texture`);
    }
    return { x: x2, y, width, height };
  }
  function crop(image, x2, y, width, height) {
    const data = new Uint8Array(width * height * 4);
    for (let row = 0; row < height; row++) {
      const from = ((image.height - 1 - (y + row)) * image.width + x2) * 4;
      data.set(image.data.subarray(from, from + width * 4), row * width * 4);
    }
    return { data, width, height };
  }
  function unpack(image, rotation) {
    const { data, width, height } = image;
    const out = new Uint8Array(data.length);
    const copy = (to, fromX, fromY) => out.set(data.subarray((fromY * width + fromX) * 4, (fromY * width + fromX) * 4 + 4), to * 4);
    switch (rotation) {
      case SpritePackingRotation.None:
        return image;
      case SpritePackingRotation.FlipHorizontal:
      case SpritePackingRotation.FlipVertical:
      case SpritePackingRotation.Rotate180: {
        const flipX = rotation !== SpritePackingRotation.FlipVertical;
        const flipY = rotation !== SpritePackingRotation.FlipHorizontal;
        for (let row = 0; row < height; row++) {
          for (let col = 0; col < width; col++) {
            copy(row * width + col, flipX ? width - 1 - col : col, flipY ? height - 1 - row : row);
          }
        }
        return { data: out, width, height };
      }
      case SpritePackingRotation.Rotate90:
        for (let row = 0; row < width; row++) {
          for (let col = 0; col < height; col++)
            copy(row * height + col, width - 1 - row, col);
        }
        return { data: out, width: height, height: width };
      default:
        throw new UnsupportedError("sprite packing rotation", rotation, "SpritePackingRotation defines 0 to 4");
    }
  }
  function flipRows({ data, width, height }) {
    const out = new Uint8Array(data.length);
    const stride = width * 4;
    for (let row = 0; row < height; row++) {
      out.set(data.subarray(row * stride, row * stride + stride), (height - 1 - row) * stride);
    }
    return { data: out, width, height };
  }
  function meshMask(sprite, rect, version, width, height) {
    const scale = sprite.m_PixelsToUnits;
    const pivot = sprite.m_Pivot ?? { x: 0.5, y: 0.5 };
    const dx = f32(f32(sprite.m_Rect.width * pivot.x) - rect.textureRectOffset.x);
    const dy = f32(f32(sprite.m_Rect.height * pivot.y) - rect.textureRectOffset.y);
    const mask = new Uint8Array(width * height);
    for (const triangle of meshTriangles(sprite, version)) {
      const moved = triangle.map(([x2, y]) => [f32(f32(x2 * scale) + dx), f32(f32(y * scale) + dy)]);
      fillTriangle(mask, width, height, moved);
    }
    return mask;
  }
  function meshTriangles(sprite, version) {
    const rd = sprite.m_RD;
    const triangles = [];
    if (rd.vertices && rd.indices) {
      const { vertices, indices } = rd;
      for (let i2 = 0; i2 + 2 < indices.length; i2 += 3) {
        triangles.push([indices[i2], indices[i2 + 1], indices[i2 + 2]].map((index) => {
          const vertex = vertices[index];
          if (!vertex)
            throw new CorruptError(`sprite mesh index ${index} is past its vertices`);
          return [vertex.pos.x, vertex.pos.y];
        }));
      }
      return triangles;
    }
    const vd = rd.m_VertexData;
    const channel = vd?.m_Channels[0];
    if (!vd || !channel || !rd.m_SubMeshes || !rd.m_IndexBuffer) {
      throw new CorruptError("sprite has no mesh: m_RD has neither vertices nor m_VertexData");
    }
    if (channel.format !== 0) {
      throw new UnsupportedError("sprite vertex format", channel.format, "upstream reads sprite positions as 32-bit floats only");
    }
    const indexFormat = rd.m_IndexFormat ?? 0;
    if (indexFormat !== 0) {
      throw new UnsupportedError("sprite index format", indexFormat, "sprite mesh indices are read as UInt16 (IndexFormat 0) only");
    }
    const stream = streamLayout(vd.m_Channels, vd.m_VertexCount, version)[channel.stream];
    const vertexData2 = view(vd.m_DataSize);
    const indexData = view(rd.m_IndexBuffer);
    for (const subMesh2 of rd.m_SubMeshes) {
      const vertices = [];
      for (let v = 0; v < subMesh2.vertexCount; v++) {
        const at = stream.offset + (subMesh2.firstVertex + v) * stream.stride + channel.offset;
        if (at + 12 > vertexData2.byteLength) {
          throw new CorruptError(`sprite vertex ${subMesh2.firstVertex + v} at byte ${at} runs past the ${vertexData2.byteLength} bytes of m_DataSize`);
        }
        vertices.push([vertexData2.getFloat32(at, true), vertexData2.getFloat32(at + 4, true)]);
      }
      const count2 = Math.floor(subMesh2.indexCount / 3);
      if (subMesh2.firstByte + count2 * 6 > indexData.byteLength) {
        throw new CorruptError(`sprite sub-mesh indices ${subMesh2.firstByte}+${count2 * 6} run past the ${indexData.byteLength} bytes of m_IndexBuffer`);
      }
      for (let t = 0; t < count2; t++) {
        const triangle = [];
        for (let k = 0; k < 3; k++) {
          const index = indexData.getUint16(subMesh2.firstByte + (t * 3 + k) * 2, true);
          const vertex = vertices[index - subMesh2.firstVertex];
          if (!vertex) {
            throw new CorruptError(`sprite mesh index ${index} is outside its sub-mesh's vertices ${subMesh2.firstVertex}..${subMesh2.firstVertex + subMesh2.vertexCount - 1}`);
          }
          triangle.push(vertex);
        }
        triangles.push(triangle);
      }
    }
    return triangles;
  }
  function view(bytes) {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  function streamLayout(channels, vertexCount, version) {
    const count2 = Math.max(...channels.map((c) => c.stream)) + 1;
    const streams = [];
    let offset = 0;
    for (let s = 0; s < count2; s++) {
      let stride = 0;
      for (const channel of channels) {
        const dimension = channel.dimension & 15;
        if (channel.stream === s && dimension > 0) {
          stride += dimension * vertexFormatSize(channel.format, version);
        }
      }
      streams.push({ offset, stride });
      offset = Math.ceil((offset + vertexCount * stride) / 16) * 16;
    }
    return streams;
  }
  function vertexFormatSize(format, [major]) {
    const sizes = major < 2017 ? [4, 2, 1, 1, 4] : major < 2019 ? [4, 2, 1, 1, 1, 2, 2, 1, 1, 2, 2, 4, 4] : [4, 2, 1, 1, 2, 2, 1, 1, 2, 2, 4, 4];
    const size = sizes[format];
    if (size === void 0) {
      throw new UnsupportedError("sprite vertex format", format, `not a vertex format of Unity ${major}`);
    }
    return size;
  }
  function fillTriangle(mask, width, height, corners) {
    let [a, b, c] = corners;
    if (near(a, c) || collinear(a, b, c) || collinear(b, c, a))
      return;
    let sum = 0;
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      sum = f32(sum + f32(f32(p[0] * q[1]) - f32(q[0] * p[1])));
    }
    if (sum < 0)
      [b, c] = [c, b];
    const ring = [a, b, c].map(([x2, y]) => [x2, snap(y)]);
    const edges = scanEdges(ring);
    const xs = [a[0], b[0], c[0]];
    const ys = [a[1], b[1], c[1]];
    const left = Math.max(Math.floor(Math.min(...xs)), 0);
    const right = Math.min(Math.ceil(Math.max(...xs)), width);
    const bottom = Math.max(Math.floor(Math.min(...ys)), 0);
    const top = Math.min(Math.ceil(Math.max(...ys)), height);
    const span = right - left;
    if (span <= 0 || edges.length === 0)
      return;
    const coverage = new Float32Array(span);
    for (let row = bottom; row < top; row++) {
      coverage.fill(0);
      for (let sub = 0; sub < 8; sub++) {
        const y = row + sub / 8;
        const hits = [];
        for (const edge of edges) {
          if (y < edge.y0 || y > edge.y1)
            continue;
          const x2 = f32(f32(edge.p * y) + edge.q);
          const times = y === edge.y0 ? edge.emit0 : y === edge.y1 ? edge.emit1 : 1;
          for (let t = 0; t < times; t++)
            hits.push(x2);
        }
        hits.sort((m, n) => m - n);
        for (let h = 0; h + 1 < hits.length; h += 2) {
          addSpan(coverage, hits[h] - left, hits[h + 1] - left);
        }
      }
      for (let i2 = 0; i2 < span; i2++)
        if (coverage[i2] >= 0.5)
          mask[row * width + left + i2] = 1;
    }
  }
  function addSpan(coverage, spanStart, spanEnd) {
    const start = f32(spanStart);
    const end = f32(spanEnd);
    const startX = Math.floor(start);
    const endX = Math.floor(end);
    if (startX >= 0 && startX < coverage.length) {
      coverage[startX] = f32(coverage[startX] + f32(startX + 1 - start) / 8);
    }
    if (endX >= 0 && endX < coverage.length) {
      coverage[endX] = f32(coverage[endX] + f32(end - endX) / 8);
    }
    for (let x2 = Math.max(startX + 1, 0); x2 < Math.min(endX, coverage.length); x2++) {
      coverage[x2] = f32(coverage[x2] + 0.125);
    }
  }
  function scanEdges(ring) {
    const n = ring.length;
    const kind = ring.map(([x2, y], i2) => {
      const [nx, ny] = ring[(i2 + 1) % n];
      if (y === ny)
        return x2 < nx ? 3 : 2;
      return y < ny ? 1 : 0;
    });
    const EMITS = [
      [[0, 1], [1, 1], [2, 0], [1, 0]],
      [[1, 1], [0, 1], [1, 0], [2, 0]],
      [[0, 1], [0, 2], [0, 0], [0, 0]],
      [[0, 2], [0, 1], [0, 0], [0, 0]]
    ];
    const start = new Array(n).fill(0);
    const end = new Array(n).fill(0);
    for (let i2 = 0; i2 < n; i2++) {
      const before = (i2 + n - 1) % n;
      const [emitEnd, emitStart] = EMITS[kind[before]][kind[i2]];
      end[before] = emitEnd;
      start[i2] = emitStart;
    }
    const edges = [];
    for (let i2 = 0; i2 < n; i2++) {
      if (kind[i2] >= 2)
        continue;
      let from = ring[i2];
      let to = ring[(i2 + 1) % n];
      let emit0 = start[i2];
      let emit1 = end[i2];
      if (kind[i2] === 0)
        [from, to, emit0, emit1] = [to, from, emit1, emit0];
      edges.push({ ...line(from, to), y0: from[1], y1: to[1], emit0, emit1 });
    }
    return edges;
  }
  function line([x0, y0], [x1, y1]) {
    const dy = f32(y1 - y0);
    const cx = f32(f32(x0 + x1) * 0.5);
    const cy = f32(f32(y0 + y1) * 0.5);
    const [ax, ay, bx, by] = [f32(x0 - cx), f32(y0 - cy), f32(x1 - cx), f32(y1 - cy)];
    const p = f32(f32(bx - ax) / dy);
    const q = f32(f32(f32(ax * by) - f32(bx * ay)) / dy);
    return { p, q: f32(q + f32(cx - f32(p * cy))) };
  }
  function snap(y) {
    const scaled = f32(y * 8);
    return Math.sign(scaled) * Math.round(Math.abs(scaled)) / 8;
  }
  function near([ax, ay], [bx, by]) {
    const limit2 = f32(0.2);
    return Math.abs(f32(ax - bx)) < limit2 && Math.abs(f32(ay - by)) < limit2;
  }
  function collinear([px, py], [qx, qy], [rx, ry]) {
    const cross = f32(f32(f32(qy - py) * f32(rx - qx)) - f32(f32(qx - px) * f32(ry - qy)));
    const limit2 = f32(3e-3);
    return cross > -limit2 && cross < limit2;
  }
  function isImage(asset) {
    return asset.type === "Texture2D" || asset.type === "Sprite";
  }
  function imageInfo(asset) {
    checkImage$1(asset, "imageInfo");
    if (asset.type === "Texture2D")
      return textureInfo(asset);
    const packed = asset.type === "PackedSprite";
    const env = packed ? asset.atlas.env : asset.env;
    const located = locateSprite(packed ? asset : asset.reader, env);
    const { sprite, rect, texture: textureObj, atlas } = located;
    const texture2 = textureInfo(textureAsset(env, textureObj));
    const size = spriteSize(rect, texture2.width, texture2.height);
    const { settingsRaw } = rect;
    return {
      ...texture2,
      kind: "Sprite",
      name: asset.name,
      path: packed ? void 0 : asset.path,
      pathId: packed ? asset.atlas.pathId : asset.pathId,
      file: packed ? asset.atlas.file : asset.file,
      width: size.width,
      height: size.height,
      sprite: {
        rect: sprite.m_Rect,
        textureRect: rect.textureRect,
        // Upstream's default, for files before 5.4.1p3 that have none.
        pivot: sprite.m_Pivot ?? { x: 0.5, y: 0.5 },
        border: sprite.m_Border,
        pixelsPerUnit: sprite.m_PixelsToUnits,
        packed: (settingsRaw & 1) === 1,
        packingMode: (settingsRaw >> 1 & 1) === 0 ? "tight" : "rectangle",
        rotation: settingsRaw >> 2 & 15,
        atlas: atlas?.m_Name,
        texture: texture2
      }
    };
  }
  async function decodeImage(asset, options = {}) {
    const info = imageInfo(asset);
    await ensureTexture({ wasmPath: options.wasmPath });
    const { decodedTextures } = options;
    const image = asset.type === "Texture2D" ? await decodeTextureObject(asset.reader, decodedTextures) : asset.type === "PackedSprite" ? await decodeSprite(asset, asset.atlas.env, { decodedTextures }) : await decodeSprite(asset.reader, asset.env, { decodedTextures });
    return { ...info, width: image.width, height: image.height, rgba: image.data };
  }
  function textureInfo(asset) {
    const texture2 = readTexture2D(asset.reader);
    const { m_Width: width, m_Height: height, m_TextureFormat: format } = texture2;
    const settings = texture2.m_TextureSettings;
    const wrap = (axis) => axis ?? settings.m_WrapMode ?? 0;
    const inline = texture2["image data"].length;
    const stream = texture2.m_StreamData;
    const streamed = inline === 0 && stream !== void 0 && stream.path !== "";
    return {
      kind: "Texture2D",
      name: asset.name,
      path: asset.path,
      pathId: asset.pathId,
      file: asset.file,
      width,
      height,
      format,
      formatName: FORMAT_NAMES.get(format) ?? "unknown",
      compression: compressionOf(format),
      mipCount: mipCountOf(texture2),
      readable: texture2.m_IsReadable === true,
      colorSpace: texture2.m_ColorSpace === 0 ? "linear" : "srgb",
      filterMode: settings.m_FilterMode,
      // 2017.1: one wrap mode per axis.
      wrapMode: { u: wrap(settings.m_WrapU), v: wrap(settings.m_WrapV), w: wrap(settings.m_WrapW) },
      platform: asset.reader.platform,
      encodedSize: streamed ? stream.size : inline,
      streamed
    };
  }
  var FAMILIES = [
    ["DXT", "bc"],
    ["BC", "bc"],
    ["ETC2_", "etc2"],
    ["ETC_", "etc"],
    ["EAC_", "eac"],
    ["PVRTC_", "pvrtc"],
    ["ATC_", "atc"],
    ["ASTC_", "astc"]
  ];
  function compressionOf(format) {
    const name = FORMAT_NAMES.get(format);
    if (name === void 0)
      return "unknown";
    if (name.endsWith("Crunched"))
      return "crunch";
    return FAMILIES.find(([prefix]) => name.startsWith(prefix))?.[1] ?? "none";
  }
  var assetsByObject = /* @__PURE__ */ new WeakMap();
  function textureAsset(env, obj) {
    let byObject = assetsByObject.get(env);
    if (!byObject) {
      byObject = new Map([...env.assets("Texture2D")].map((a) => [a.reader, a]));
      assetsByObject.set(env, byObject);
    }
    return byObject.get(obj);
  }
  function checkImage$1(asset, fn) {
    const { type, typeName } = asset ?? {};
    if (type === "Texture2D" || type === "Sprite" || type === "PackedSprite")
      return;
    const got2 = typeName === void 0 ? String(asset) : `an asset of class ${String(typeName)}`;
    throw new TypeError(`${fn}: expected a Texture2D or Sprite asset or a PackedSprite, got ${got2}`);
  }
  var SIGNATURE2 = [137, 80, 78, 71, 13, 10, 26, 10];
  var PNG_MAX = 2147483647;
  var STORED_MAX = 65535;
  var ZLIB_HEADER = [120, 1];
  var ADLER_MOD = 65521;
  var ADLER_NMAX = 5552;
  function encodePng(image) {
    const { data, width, height } = image;
    const stride = checkImage(image, "encodePng");
    const raw = height * (stride + 1);
    const blocks = Math.ceil(raw / STORED_MAX);
    const idatLength = ZLIB_HEADER.length + blocks * 5 + raw + 4;
    if (idatLength > PNG_MAX) {
      throw new RangeError(`encodePng: ${width} x ${height} needs ${idatLength} bytes of image data, more than one PNG chunk holds (${PNG_MAX})`);
    }
    return writePng(width, height, idatLength, (out, view2, start) => {
      out.set(ZLIB_HEADER, start);
      let pos = start + ZLIB_HEADER.length;
      let a = 1;
      let b = 0;
      for (let from = 0; from < raw; from += STORED_MAX) {
        const length = Math.min(STORED_MAX, raw - from);
        out[pos] = from + length === raw ? 1 : 0;
        view2.setUint16(pos + 1, length, true);
        view2.setUint16(pos + 3, ~length & 65535, true);
        pos += 5;
        copyRows(out, pos, data, stride, from, length);
        for (let i2 = pos, end = pos + length; i2 < end; ) {
          const stop = Math.min(end, i2 + ADLER_NMAX);
          for (; i2 < stop; i2++) {
            a += out[i2];
            b += a;
          }
          a %= ADLER_MOD;
          b %= ADLER_MOD;
        }
        pos += length;
      }
      view2.setUint32(pos, (b << 16 | a) >>> 0);
    });
  }
  function checkImage(image, name) {
    const { data, width, height } = image;
    if (!(data instanceof Uint8Array)) {
      const value = data;
      const got2 = typeof value === "object" && value !== null ? value.constructor?.name ?? "object" : String(value);
      throw new TypeError(`${name}: image.data must be a Uint8Array, got ${got2}`);
    }
    if (!Number.isInteger(width) || !Number.isInteger(height)) {
      throw new TypeError(`${name}: image size ${width} x ${height} is not an integer size`);
    }
    if (width < 1 || height < 1 || width > PNG_MAX || height > PNG_MAX) {
      throw new RangeError(`${name}: image size ${width} x ${height} is outside 1 to ${PNG_MAX} pixels a side`);
    }
    const stride = width * 4;
    if (data.length !== stride * height) {
      throw new RangeError(`${name}: image data is ${data.length} bytes, ${width} x ${height} RGBA needs ${stride * height}`);
    }
    return stride;
  }
  function writePng(width, height, idatLength, fill) {
    const out = new Uint8Array(SIGNATURE2.length + (12 + 13) + (12 + idatLength) + 12);
    const view2 = new DataView(out.buffer);
    out.set(SIGNATURE2, 0);
    let at = SIGNATURE2.length;
    at = chunk(out, view2, at, "IHDR", 13, (start) => {
      view2.setUint32(start, width);
      view2.setUint32(start + 4, height);
      out.set([8, 6, 0, 0, 0], start + 8);
    });
    at = chunk(out, view2, at, "IDAT", idatLength, (start) => fill(out, view2, start));
    chunk(out, view2, at, "IEND", 0, () => {
    });
    return out;
  }
  function copyRows(out, at, data, stride, from, length) {
    const line2 = stride + 1;
    for (let offset = from, end = from + length; offset < end; ) {
      const row = Math.floor(offset / line2);
      const column = offset - row * line2;
      const stop = Math.min(end, (row + 1) * line2);
      if (column === 0) {
        offset++;
        continue;
      }
      const pixels = row * stride + column - 1;
      out.set(data.subarray(pixels, pixels + (stop - offset)), at + (offset - from));
      offset = stop;
    }
  }
  function chunk(out, view2, at, type, length, fill) {
    view2.setUint32(at, length);
    for (let i2 = 0; i2 < 4; i2++)
      out[at + 4 + i2] = type.charCodeAt(i2);
    fill(at + 8);
    view2.setUint32(at + 8 + length, crc32(out, at + 4, at + 8 + length));
    return at + 12 + length;
  }
  var CRUNCH = /* @__PURE__ */ new Set([
    TextureFormat.DXT1Crunched,
    TextureFormat.DXT5Crunched,
    TextureFormat.ETC_RGB4Crunched,
    TextureFormat.ETC2_RGBA8Crunched
  ]);

  // node_modules/fflate/esm/browser.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i2 = 0; i2 < 31; ++i2) {
      b[i2] = start += 1 << eb[i2 - 1];
    }
    var r = new i32(b[30]);
    for (var i2 = 1; i2 < 30; ++i2) {
      for (var j = b[i2]; j < b[i2 + 1]; ++j) {
        r[j] = j - b[i2] << 5 | i2;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var hMap = (function(cd, mb, r) {
    var s = cd.length;
    var i2 = 0;
    var l = new u16(mb);
    for (; i2 < s; ++i2) {
      if (cd[i2])
        ++l[cd[i2] - 1];
    }
    var le = new u16(mb);
    for (i2 = 1; i2 < mb; ++i2) {
      le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
    }
    var co;
    if (r) {
      co = new u16(1 << mb);
      var rvb = 15 - mb;
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          var sv = i2 << 4 | cd[i2];
          var r_1 = mb - cd[i2];
          var v = le[cd[i2] - 1]++ << r_1;
          for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
            co[rev[v] >> rvb] = sv;
          }
        }
      }
    } else {
      co = new u16(s);
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
        }
      }
    }
    return co;
  });
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
  var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
  var max = function(a) {
    var m = a[0];
    for (var i2 = 1; i2 < a.length; ++i2) {
      if (a[i2] > m)
        m = a[i2];
    }
    return m;
  };
  var bits = function(d, p, m) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
  };
  var bits16 = function(d, p) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
  };
  var shft = function(p) {
    return (p + 7) / 8 | 0;
  };
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "extra field too long",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data"
    // determined by unknown compression method
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var inflt = function(dat, st, buf, dict) {
    var sl = dat.length, dl = dict ? dict.length : 0;
    if (!sl || st.f && !st.l)
      return buf || new u8(0);
    var noBuf = !buf;
    var resize = noBuf || st.i != 2;
    var noSt = st.i;
    if (noBuf)
      buf = new u8(sl * 3);
    var cbuf = function(l2) {
      var bl = buf.length;
      if (l2 > bl) {
        var nbuf = new u8(Math.max(bl * 2, l2));
        nbuf.set(buf);
        buf = nbuf;
      }
    };
    var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
    var tbts = sl * 8;
    do {
      if (!lm) {
        final = bits(dat, pos, 1);
        var type = bits(dat, pos + 1, 3);
        pos += 3;
        if (!type) {
          var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
          if (t > sl) {
            if (noSt)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + l);
          buf.set(dat.subarray(s, t), bt);
          st.b = bt += l, st.p = pos = t * 8, st.f = final;
          continue;
        } else if (type == 1)
          lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
        else if (type == 2) {
          var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
          var tl = hLit + bits(dat, pos + 5, 31) + 1;
          pos += 14;
          var ldt = new u8(tl);
          var clt = new u8(19);
          for (var i2 = 0; i2 < hcLen; ++i2) {
            clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
          }
          pos += hcLen * 3;
          var clb = max(clt), clbmsk = (1 << clb) - 1;
          var clm = hMap(clt, clb, 1);
          for (var i2 = 0; i2 < tl; ) {
            var r = clm[bits(dat, pos, clbmsk)];
            pos += r & 15;
            var s = r >> 4;
            if (s < 16) {
              ldt[i2++] = s;
            } else {
              var c = 0, n = 0;
              if (s == 16)
                n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
              else if (s == 17)
                n = 3 + bits(dat, pos, 7), pos += 3;
              else if (s == 18)
                n = 11 + bits(dat, pos, 127), pos += 7;
              while (n--)
                ldt[i2++] = c;
            }
          }
          var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
          lbt = max(lt);
          dbt = max(dt);
          lm = hMap(lt, lbt, 1);
          dm = hMap(dt, dbt, 1);
        } else
          err(1);
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
      }
      if (resize)
        cbuf(bt + 131072);
      var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
      var lpos = pos;
      for (; ; lpos = pos) {
        var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
        pos += c & 15;
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (!c)
          err(2);
        if (sym < 256)
          buf[bt++] = sym;
        else if (sym == 256) {
          lpos = pos, lm = null;
          break;
        } else {
          var add = sym - 254;
          if (sym > 264) {
            var i2 = sym - 257, b = fleb[i2];
            add = bits(dat, pos, (1 << b) - 1) + fl[i2];
            pos += b;
          }
          var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
          if (!d)
            err(3);
          pos += d & 15;
          var dt = fd[dsym];
          if (dsym > 3) {
            var b = fdeb[dsym];
            dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
          }
          if (pos > tbts) {
            if (noSt)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + 131072);
          var end = bt + add;
          if (bt < dt) {
            var shift = dl - dt, dend = Math.min(dt, end);
            if (shift + bt < 0)
              err(3);
            for (; bt < dend; ++bt)
              buf[bt] = dict[shift + bt];
          }
          for (; bt < end; ++bt)
            buf[bt] = buf[bt - dt];
        }
      }
      st.l = lm, st.p = lpos, st.b = bt, st.f = final;
      if (lm)
        final = 1, st.m = lbt, st.d = dm, st.n = dbt;
    } while (!final);
    return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
  };
  var et = /* @__PURE__ */ new u8(0);
  var b2 = function(d, b) {
    return d[b] | d[b + 1] << 8;
  };
  var b4 = function(d, b) {
    return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
  };
  var b8 = function(d, b) {
    return b4(d, b) + b4(d, b + 4) * 4294967296;
  };
  function inflateSync(data, opts) {
    return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
  }
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }
  var dutf8 = function(d) {
    for (var r = "", i2 = 0; ; ) {
      var c = d[i2++];
      var eb = (c > 127) + (c > 223) + (c > 239);
      if (i2 + eb > d.length)
        return { s: r, r: slc(d, i2 - 1) };
      if (!eb)
        r += String.fromCharCode(c);
      else if (eb == 3) {
        c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
      } else if (eb & 1)
        r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
      else
        r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
    }
  };
  function strFromU8(dat, latin1) {
    if (latin1) {
      var r = "";
      for (var i2 = 0; i2 < dat.length; i2 += 16384)
        r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
      return r;
    } else if (td) {
      return td.decode(dat);
    } else {
      var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
      if (r.length)
        err(8);
      return s;
    }
  }
  var slzh = function(d, b) {
    return b + 30 + b2(d, b + 26) + b2(d, b + 28);
  };
  var zh = function(d, b, z) {
    var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = strFromU8(d.subarray(b + 46, b + 46 + fnl), !(b2(d, b + 8) & 2048)), es = b + 46 + fnl;
    var _a2 = z64hs(d, es, efl, z, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
    return [b2(d, b + 10), sc, su, fn, es + efl + b2(d, b + 32), off];
  };
  var z64hs = function(d, b, l, z, sc, su, off) {
    var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
    var nf = nsc + nsu + noff;
    if (z && nf) {
      for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
        if (b2(d, b) == 1) {
          return [
            nsc ? b8(d, b + 4 + 8 * nsu) : sc,
            nsu ? b8(d, b + 4) : su,
            noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
            1
          ];
        }
      }
      if (z < 2)
        err(13);
    }
    return [sc, su, off, 0];
  };
  function unzipSync(data, opts) {
    var files = {};
    var e = data.length - 22;
    for (; b4(data, e) != 101010256; --e) {
      if (!e || data.length - e > 65558)
        err(13);
    }
    ;
    var c = b2(data, e + 8);
    if (!c)
      return {};
    var o = b4(data, e + 16);
    var z = b4(data, e - 20) == 117853008;
    if (z) {
      var ze = b4(data, e - 12);
      z = b4(data, ze) == 101075792;
      if (z) {
        c = b4(data, ze + 32);
        o = b4(data, ze + 48);
      }
    }
    var fltr = opts && opts.filter;
    for (var i2 = 0; i2 < c; ++i2) {
      var _a2 = zh(data, o, z), c_2 = _a2[0], sc = _a2[1], su = _a2[2], fn = _a2[3], no = _a2[4], off = _a2[5], b = slzh(data, off);
      o = no;
      if (!fltr || fltr({
        name: fn,
        size: sc,
        originalSize: su,
        compression: c_2
      })) {
        if (!c_2)
          files[fn] = slc(data, b, b + sc);
        else if (c_2 == 8)
          files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
        else
          err(14, "unknown compression type " + c_2);
      }
    }
    return files;
  }

  // sw-src.js
  var GH_RAW = "https://raw.githubusercontent.com/1gn0t0/4553T5/gh-pages/assets";
  var VOICE_CDN = "https://dntgnyxcho2sk.cloudfront.net/asset_bundles/DirectDownloadBundles";
  var VOICE_PACK_BASE = "https://raw.githubusercontent.com/1gn0t0/V01C35/gh-pages/voices";
  var voicePacks = /* @__PURE__ */ new Map();
  var voicePackPending = /* @__PURE__ */ new Map();
  function voicePackCandidates(name) {
    const m = /^(.+?)_\d{4}(?:_\d{2})?(?:_[b-z])?(_r18|_u17|_r18b)?$/.exec(name);
    if (!m) return [];
    const base = m[1] + (m[2] || "");
    const out = [base];
    const bm = /^(.+_\d+)([b-z])(_r18|_u17|_r18b)?$/.exec(base);
    const stripped = bm ? bm[1] + (bm[3] || "") : null;
    if (stripped && !out.includes(stripped)) out.unshift(stripped);
    const parts = base.split("_");
    for (let i2 = 0; i2 < parts.length - 1; i2++) {
      if (/^\d/.test(parts[i2])) {
        const head = parts[0].startsWith("chr") ? "chr" : parts[0];
        const cand = [head].concat(parts.slice(i2)).join("_");
        if (!out.includes(cand)) out.push(cand);
        break;
      }
    }
    for (const cand of out.slice()) {
      const vm = /^(.*?)_[1-4](_r18|_u17|_r18b)?$/.exec(cand);
      if (vm) {
        const shared = vm[1] + (vm[2] || "");
        if (!out.includes(shared)) out.push(shared);
      }
    }
    return out;
  }
  async function getVoicePack(scene) {
    if (voicePacks.has(scene)) return voicePacks.get(scene);
    if (voicePackPending.has(scene)) return voicePackPending.get(scene);
    const job = (async () => {
      try {
        const url = VOICE_PACK_BASE + "/" + scene + "_voices.zip";
        const r = await fetch(url, { cache: "no-cache" });
        if (!r.ok) return null;
        const files = unzipSync(new Uint8Array(await r.arrayBuffer()));
        const pack = /* @__PURE__ */ new Map();
        for (const [path, data] of Object.entries(files)) {
          if (path.endsWith(".ogg")) pack.set(path.split("/").pop().replace(/\.ogg$/, ""), data);
        }
        voicePacks.set(scene, pack);
        return pack;
      } catch (e) {
        return null;
      } finally {
        voicePackPending.delete(scene);
      }
    })();
    voicePackPending.set(scene, job);
    return job;
  }
  async function resolveVoiceFromPack(name) {
    for (const scene of voicePackCandidates(name)) {
      const pack = await getVoicePack(scene);
      if (pack && pack.has(name)) {
        const data = pack.get(name);
        return new Response(data, {
          status: 200,
          headers: {
            "Content-Type": "audio/ogg",
            "Cache-Control": "public, max-age=86400"
          }
        });
      }
    }
    return null;
  }
  async function resolveVoice(name) {
    if (!/^[A-Za-z0-9_.\-]+$/.test(name)) return null;
    const fromPack = await resolveVoiceFromPack(name);
    if (fromPack) return fromPack;
    const folder = name.replace(/_\d{4}(?:_\d{2})?(?:_r18|_u17|_r18b|_r18_)?$/, "") || name;
    const sub = name.includes("_r18") ? "Voice_r18" : "Voice";
    const urls = [];
    for (const [f2, fn] of [[folder, name], [folder.toLowerCase(), name.toLowerCase()]]) {
      const u = VOICE_CDN + "/Adv/" + sub + "/" + f2 + "/" + fn + ".ogg";
      if (!urls.includes(u)) urls.push(u);
    }
    for (const url of urls) {
      try {
        const r = await fetch(url, { cache: "no-cache" });
        if (!r.ok) continue;
        const buf = await r.arrayBuffer();
        if (buf.byteLength < 64) continue;
        const head = new Uint8Array(buf, 0, 4);
        if (head[0] !== 79 || head[1] !== 103 || head[2] !== 103 || head[3] !== 83) continue;
        return new Response(buf, {
          status: 200,
          headers: { "Content-Type": "audio/ogg", "Cache-Control": "public, max-age=86400" }
        });
      } catch (e) {
      }
    }
    return null;
  }
  async function withRange(req, res) {
    const range = req.headers.get("range");
    if (!range || res.status !== 200) return res;
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m) return res;
    const buf = new Uint8Array(await res.arrayBuffer());
    const total = buf.byteLength;
    let start = m[1] ? Number(m[1]) : 0;
    let end = m[2] ? Number(m[2]) : total - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= total) {
      return new Response("", {
        status: 416,
        headers: { "Content-Range": "bytes */" + total }
      });
    }
    end = Math.min(end, total - 1);
    const slice = buf.subarray(start, end + 1);
    const h = new Headers(res.headers);
    h.set("Accept-Ranges", "bytes");
    h.set("Content-Range", "bytes " + start + "-" + end + "/" + total);
    h.set("Content-Length", String(slice.byteLength));
    return new Response(slice, { status: 206, headers: h });
  }
  function msgpackDecode(buf) {
    if (!(buf instanceof Uint8Array)) buf = new Uint8Array(buf || []);
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const td2 = new TextDecoder();
    let pos = 0;
    const str = (n) => {
      const s = td2.decode(buf.subarray(pos, pos + n));
      pos += n;
      return s;
    };
    const bin = (n) => {
      const v = buf.subarray(pos, pos + n);
      pos += n;
      return v;
    };
    const ext = (n) => {
      pos += n + 1;
      return null;
    };
    function read() {
      const b = buf[pos++];
      if (b <= 127) return b;
      if (b >= 224) return b - 256;
      if (b >= 160 && b <= 191) return str(b & 31);
      if (b >= 144 && b <= 159) return arr(b & 15);
      if (b >= 128 && b <= 143) return map(b & 15);
      switch (b) {
        case 192:
          return null;
        case 194:
          return false;
        case 195:
          return true;
        case 196:
          return bin(dv.getUint8(pos++));
        case 197: {
          const n = dv.getUint16(pos);
          pos += 2;
          return bin(n);
        }
        case 198: {
          const n = dv.getUint32(pos);
          pos += 4;
          return bin(n);
        }
        case 202: {
          const v = dv.getFloat32(pos);
          pos += 4;
          return v;
        }
        case 203: {
          const v = dv.getFloat64(pos);
          pos += 8;
          return v;
        }
        case 204:
          return dv.getUint8(pos++);
        case 205: {
          const v = dv.getUint16(pos);
          pos += 2;
          return v;
        }
        case 206: {
          const v = dv.getUint32(pos);
          pos += 4;
          return v;
        }
        case 207: {
          const v = Number(dv.getBigUint64(pos));
          pos += 8;
          return v;
        }
        case 208:
          return dv.getInt8(pos++);
        case 209: {
          const v = dv.getInt16(pos);
          pos += 2;
          return v;
        }
        case 210: {
          const v = dv.getInt32(pos);
          pos += 4;
          return v;
        }
        case 211: {
          const v = Number(dv.getBigInt64(pos));
          pos += 8;
          return v;
        }
        case 212:
          return ext(1);
        case 213:
          return ext(2);
        case 214:
          return ext(4);
        case 215:
          return ext(8);
        case 216:
          return ext(16);
        case 199: {
          const n = dv.getUint8(pos);
          pos += 2;
          return ext(n);
        }
        case 200: {
          const n = dv.getUint16(pos);
          pos += 3;
          return ext(n);
        }
        case 201: {
          const n = dv.getUint32(pos);
          pos += 5;
          return ext(n);
        }
        case 217:
          return str(dv.getUint8(pos++));
        case 218: {
          const n = dv.getUint16(pos);
          pos += 2;
          return str(n);
        }
        case 219: {
          const n = dv.getUint32(pos);
          pos += 4;
          return str(n);
        }
        case 220: {
          const n = dv.getUint16(pos);
          pos += 2;
          return arr(n);
        }
        case 221: {
          const n = dv.getUint32(pos);
          pos += 4;
          return arr(n);
        }
        case 222: {
          const n = dv.getUint16(pos);
          pos += 2;
          return map(n);
        }
        case 223: {
          const n = dv.getUint32(pos);
          pos += 4;
          return map(n);
        }
        default:
          throw new Error("msgpack opcode 0x" + b.toString(16));
      }
    }
    function arr(n) {
      const v = [];
      for (let i2 = 0; i2 < n; i2++) v.push(read());
      return v;
    }
    function map(n) {
      const o = {};
      for (let i2 = 0; i2 < n; i2++) {
        const k = read(), v = read();
        o[k instanceof Uint8Array ? td2.decode(k) : k] = v;
      }
      return o;
    }
    return read();
  }
  var STORY_TABLE = GH_RAW + "/Table/table_assets_all.bundle";
  var storyOrderCache = null;
  async function getStoryOrder() {
    const r = await fetch(STORY_TABLE, { cache: "no-cache" });
    if (!r.ok) throw new Error("tabla HTTP " + r.status);
    const etag = r.headers.get("etag") || "";
    if (storyOrderCache && storyOrderCache.etag === etag) return storyOrderCache.data;
    const env = load(new Uint8Array(await r.arrayBuffer()));
    const raw = {};
    for (const a of env.assets()) {
      if (a.typeName === "TextAsset" && a.data && a.data.bytes) raw[a.name] = a.data.bytes;
    }
    if (!raw.GameEtc || !raw.String) throw new Error("tablas GameEtc/String no encontradas");
    const gameEtc = msgpackDecode(raw.GameEtc);
    const strings = msgpackDecode(raw.String)[0] || [];
    const titles = {};
    for (const row of strings) {
      if (Array.isArray(row) && row.length >= 3) titles[row[0]] = row[2] || row[1] || "";
    }
    const rows = gameEtc[15] || [];
    const out = rows.slice().sort((a, b) => a[1] - b[1] || a[8] - b[8]).map((r2, i2) => ({
      i: i2,
      id: r2[0],
      date: r2[1],
      type: r2[2],
      quest: r2[3],
      episode: r2[4],
      titleKey: r2[5],
      scenario: r2[6],
      banner: r2[7],
      order: r2[8],
      title: titles[r2[5]] || ""
    }));
    storyOrderCache = { etag, data: out };
    return out;
  }
  var TRANSITION_BUNDLE = "adv_transition_assets_all.bundle";
  var MASK_FALLBACK = Uint8Array.from([
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
    0,
    0,
    0,
    13,
    73,
    72,
    68,
    82,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    1,
    8,
    6,
    0,
    0,
    0,
    31,
    21,
    196,
    137,
    0,
    0,
    0,
    13,
    73,
    68,
    65,
    84,
    120,
    156,
    99,
    96,
    96,
    96,
    96,
    0,
    0,
    0,
    5,
    0,
    1,
    165,
    95,
    100,
    84,
    0,
    0,
    0,
    0,
    73,
    69,
    78,
    68,
    174,
    66,
    96,
    130
  ]);
  var transitionEnvPromise = null;
  async function getTransitionEnv() {
    if (!transitionEnvPromise) {
      transitionEnvPromise = (async () => {
        const r = await fetch(GH_RAW + "/Basic/" + TRANSITION_BUNDLE, { cache: "no-cache" });
        if (!r.ok) throw new Error("transicion bundle HTTP " + r.status);
        return load(new Uint8Array(await r.arrayBuffer()));
      })().catch((e) => {
        transitionEnvPromise = null;
        throw e;
      });
    }
    return transitionEnvPromise;
  }
  async function transitionMask(code, dir) {
    const name = String(code || "").toUpperCase() + "_" + String(dir || "IN").toUpperCase();
    const env = await getTransitionEnv();
    let hit = null;
    for (const a of env.assets()) {
      if (a.typeName === "Texture2D" && a.name === name) {
        hit = a;
        break;
      }
    }
    if (!hit) return null;
    await ensureTexture2();
    const { rgba, width, height } = checkDecoded(await decodeSerialized(hit));
    const W = 320, H = 180;
    const out = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) {
      const sy = Math.min(height - 1, Math.floor(y * height / H));
      for (let x2 = 0; x2 < W; x2++) {
        const sx = Math.min(width - 1, Math.floor(x2 * width / W));
        const a = rgba[(sy * width + sx) * 4 + 3];
        const j = (y * W + x2) * 4;
        out[j] = a;
        out[j + 1] = a;
        out[j + 2] = a;
        out[j + 3] = 255;
      }
    }
    return encodePng({ data: out, width: W, height: H });
  }
  var SCOPE = self.registration ? self.registration.scope : "/";
  var BUNDLE_PREFIX = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__bundle__/([^/]+)/(.+)$");
  var SCENE_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__scene__/([^/?]+)(\\?.*)?$");
  var SCENES_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__scenes__$");
  var STATUS_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__status__$");
  var PRELOAD_STREAM_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__preload__/([^/?]+)");
  var MASK_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__mask__/([^/]+)/([^/?]+)");
  var ACTOR_MANIFEST_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__actorman__/([^/?]+)");
  var EV_LAYERS_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__evlayers__/([^/?]+)");
  var EV_SPRITE_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__evsprite__/([^/]+)/([^/?]+)");
  var SPINE_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__spine__/([^/]+)/(.+)$");
  var SPINE_MANIFEST_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__spineman__/([^/?]+)");
  var STORY_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "__storyorder__$");
  var spineFiles = /* @__PURE__ */ new Map();
  function scriptBundleInfos() {
    const out = [];
    for (const e of ENTRIES) {
      const name = e.name || "";
      if (name !== "adv_assets_all.bundle" && !/^r18_adv_assets_adv_scenario_/.test(name)) continue;
      const r18 = name.startsWith("r18_");
      out.push({
        name,
        folder: e.folder || (r18 ? "R18" : "Basic"),
        group: r18 ? "r18" : "basic",
        r18
      });
    }
    return out;
  }
  var scriptEnv = /* @__PURE__ */ new Map();
  var scriptIndex = /* @__PURE__ */ new Map();
  async function getScriptEnv(info) {
    if (scriptEnv.has(info.name)) return scriptEnv.get(info.name);
    const url = GH_RAW + "/" + info.folder + "/" + info.name;
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error("script bundle HTTP " + r.status);
    const env = load(new Uint8Array(await r.arrayBuffer()));
    const assets = [...env.assets()].filter((a) => a.typeName === "TextAsset");
    const byName = /* @__PURE__ */ new Map();
    for (const a of assets) {
      if (!byName.has(a.name)) byName.set(a.name, []);
      byName.get(a.name).push(a);
    }
    const value = { assets, byName };
    scriptEnv.set(info.name, value);
    return value;
  }
  function isScriptText(text) {
    return typeof text === "string" && (text.startsWith("//") || text.includes("<BG>"));
  }
  function pickScript(list) {
    if (!list || !list.length) return null;
    return list.find((a) => isScriptText(a.data?.text)) || list[0];
  }
  var scriptIndexed = /* @__PURE__ */ new Set();
  async function ensureScriptIndex() {
    await ensureIndex();
    for (const info of scriptBundleInfos()) {
      if (scriptIndexed.has(info.name)) continue;
      let env = null;
      for (let attempt = 0; attempt < 3 && !env; attempt++) {
        try {
          env = await getScriptEnv(info);
        } catch (e) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
      if (!env) continue;
      for (const name of env.byName.keys()) {
        if (pickScript(env.byName.get(name))) {
          scriptIndex.set(name, {
            group: info.group,
            r18: info.r18,
            bundle: info.name,
            folder: info.folder
          });
        }
      }
      scriptIndexed.add(info.name);
    }
  }
  function scenePayload(code, meta, script) {
    const text = String(script.data?.text || "");
    let pairs = [];
    const env = scriptEnv.get(meta.bundle || (meta.r18 ? "r18_adv_assets_adv_scenario_r18.bundle" : "adv_assets_all.bundle"));
    const sibling = (env?.byName.get(code) || []).find((a) => !isScriptText(a.data?.text));
    if (sibling) {
      try {
        pairs = JSON.parse(String(sibling.data.text || "")).pairList || [];
      } catch (e) {
        pairs = [];
      }
    }
    return {
      code,
      group: meta.group,
      r18: meta.r18,
      lines: text.split("\n"),
      pairs
    };
  }
  var FAMILIES2 = {
    bg: ["adv_bg", "background"],
    ev: ["r18_adv_ev", "adv_ev", "r18_image_advstill", "image_advstill"],
    chr: ["r18_adv_chr", "adv_chr"],
    actor: ["r18_adv_chr", "adv_chr"],
    bgm: ["adv_bgm", "audio_bgm"],
    se: ["audio_se"],
    transition: ["adv_transition"],
    spine: ["r18_adv_ev_spine", "spine"],
    voice: ["adv_voice", "voice"]
  };
  var ENTRIES = [];
  var BY_NAME = /* @__PURE__ */ new Map();
  var INDEX = /* @__PURE__ */ new Map();
  var ready = null;
  var SW_STAMP = "300d9ffc22c4";
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
  self.addEventListener("message", (e) => {
    if (e.data && e.data.__swStamp && e.ports && e.ports[0]) {
      e.ports[0].postMessage(SW_STAMP);
    }
    if (e.data && e.data.__clearImageCache) {
      evSpriteCache.clear();
      evLayerCache.clear();
      bundleEnvCache.clear();
      spineFiles.clear();
      indexFetchedAt = 0;
      ENTRIES.length = 0;
      const done = (async () => {
        if (self.caches) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      })();
      if (e.ports && e.ports[0]) done.then(() => e.ports[0].postMessage("ok"));
    }
  });
  function tokensFor(bundle) {
    const stem = bundle.replace(/_[0-9a-f]{32}\.bundle$/i, "");
    const seen = /* @__PURE__ */ new Set();
    const add = (v) => {
      v = String(v).replace(/^_+|_+$/g, "").toLowerCase();
      if (v.length >= 4 && /^[a-z0-9_.\-]+$/.test(v)) seen.add(v);
    };
    add(stem);
    add(stem.replace(/\.[^.]+$/, ""));
    if (stem.includes("_assets_")) {
      const i2 = stem.indexOf("_assets_");
      const fam = stem.slice(0, i2);
      let rest = stem.slice(i2 + 8);
      add(rest);
      add(rest.replace(/\.[^.]+$/, ""));
      if (rest.startsWith(fam + "_")) rest = rest.slice(fam.length + 1);
      add(rest);
      add(rest.replace(/\.[^.]+$/, ""));
      const segs = rest.split("_");
      for (let k = 1; k < segs.length; k++) {
        const s = segs.slice(k).join("_");
        add(s);
        add(s.replace(/\.[^.]+$/, ""));
      }
    }
    return seen;
  }
  function buildIndex(entries) {
    ENTRIES = entries || [];
    BY_NAME = new Map(ENTRIES.map((e) => [e.name, e]));
    INDEX = /* @__PURE__ */ new Map();
    for (const e of ENTRIES) {
      for (const t of tokensFor(e.name)) {
        if (!INDEX.has(t)) INDEX.set(t, []);
        INDEX.get(t).push(e.name);
      }
    }
  }
  function logicalKey(stem) {
    return stem.replace(/^adv_[a-z]+_assets_/, "").replace(/\.(png|ogg|prefab|m4a)$/, "");
  }
  function candidates(name, kind) {
    if (kind === "se" && INDEX.has("adv_assets_all.bundle")) {
      return ["adv_assets_all.bundle"];
    }
    let key = String(name || "").trim().toLowerCase();
    if (/\.(png|ogg|m4a|prefab|txt)$/.test(key)) key = key.replace(/\.[^.]+$/, "");
    const fams = FAMILIES2[kind] || [];
    const scored = /* @__PURE__ */ new Map();
    const offer = (probe, weight, exact = true) => {
      for (const b of INDEX.get(probe) || []) {
        let score = weight;
        const stem = b.replace(/_[0-9a-f]{32}\.bundle$/i, "").toLowerCase();
        const lk = logicalKey(stem);
        if (exact && [probe, probe + ".png", probe + ".ogg", probe + ".prefab"].includes(lk)) score += 16;
        for (let i2 = 0; i2 < fams.length; i2++) {
          const f2 = fams[i2];
          if (b.startsWith(f2 + "_") || b.includes("_" + f2 + "_")) {
            score += Math.max(2, 14 - 3 * i2);
            break;
          }
        }
        const esc = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (b.includes("_" + key + ".bundle") || b.includes("_" + key + ".png.bundle")) score += 24;
        if (new RegExp("_(kar|other|sub)_" + esc).test(b)) score -= 24;
        if (key.includes("r18") && !b.includes("r18")) score -= 8;
        if (!key.includes("r18") && b.startsWith("r18_")) score -= 5;
        if (kind === "ev" && b.includes("image_advstill")) score -= 25;
        scored.set(b, Math.max(scored.get(b) || 0, score));
      }
    };
    offer(key, 12);
    for (const ext of [".png", ".ogg", ".prefab"]) offer(key + ext, 8);
    const noR18 = key.replace(/_r18$/, "");
    const group = noR18.replace(/[a-z]$/, "");
    const layerBase = noR18.replace(/\d+[a-z]?$/, "");
    const layerGroup = layerBase.replace(/[a-z]$/, "");
    for (const g of /* @__PURE__ */ new Set([
      noR18,
      group,
      layerBase,
      layerGroup,
      noR18.replace(/_\d+[a-z]$/, "")
    ])) {
      if (g && g !== key && g.length >= 5) offer(g, 11);
    }
    const segs = key.split("_");
    for (let cut2 = segs.length - 1; cut2 > 0; cut2--) {
      const p = segs.slice(0, cut2).join("_");
      if (p.length >= 5) offer(p, 6 - (segs.length - cut2), false);
    }
    if (!scored.size) {
      for (const b of BY_NAME.keys()) if (b.includes(key)) scored.set(b, 2);
    }
    return [...scored.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14).map(([b]) => b);
  }
  function findAsset(env, name, kind) {
    const assets = [...env.assets()];
    const target = String(name || "").replace(/\.[^.]+$/, "").toLowerCase();
    const audio = kind === "bgm" || kind === "se" || kind === "voice";
    let hit = assets.find((a) => (audio ? a.typeName === "AudioClip" : isImage(a)) && a.name.toLowerCase() === target);
    if (!hit) hit = assets.find((a) => (audio ? a.typeName === "AudioClip" : isImage(a)) && a.name.toLowerCase().includes(target));
    if (!hit && !audio) hit = assets.find((a) => isImage(a));
    return hit;
  }
  var INDEX_TTL = 10 * 60 * 1e3;
  var indexFetchedAt = 0;
  async function ensureIndex(force = false) {
    if (ENTRIES.length && !force && Date.now() - indexFetchedAt < INDEX_TTL) return;
    try {
      const r = await fetch(GH_RAW + "/bundles_index.json", { cache: "no-cache" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const entries = await r.json();
      if (!Array.isArray(entries) || !entries.length) throw new Error("indice vacio");
      buildIndex(entries);
      if (typeof bundleEnvCache !== "undefined") {
        bundleEnvCache.clear();
        evLayerCache.clear();
        evSpriteCache.clear();
      }
      indexFetchedAt = Date.now();
      return;
    } catch (e) {
      if (!ENTRIES.length) throw new Error("indice de bundles no disponible");
    }
  }
  async function ensureTexture2() {
    if (!ready) {
      ready = initTexture({ wasmPath: SCOPE + "vendor/wasm/" }).then(() => true);
    }
    return ready;
  }
  var PNG_HEADERS = { "Content-Type": "image/png", "Cache-Control": "no-store" };
  var decodeChain = Promise.resolve();
  function decodeSerialized(asset) {
    const job = decodeChain.then(() => decodeImage(asset));
    decodeChain = job.catch(() => {
    });
    return job;
  }
  function checkDecoded(img) {
    if (!img || !img.width || !img.height || !img.rgba || img.rgba.length !== img.width * img.height * 4) {
      throw new Error("decodificacion de textura invalida");
    }
    return img;
  }
  var decodedTextureCache = /* @__PURE__ */ new WeakMap();
  async function decodeActorSprite(asset, env) {
    try {
      const info = imageInfo(asset);
      const rect = info.sprite && info.sprite.rect;
      const texId = info.sprite && info.sprite.texture && info.sprite.texture.pathId;
      if (rect && texId != null) {
        const rw = Math.round(rect.width || 0), rh = Math.round(rect.height || 0);
        if (rw > 0 && rh > 0) {
          const texture2 = [...env.assets()].find(
            (a) => a.typeName === "Texture2D" && String(a.pathId) === String(texId)
          );
          if (texture2) {
            let full = decodedTextureCache.get(texture2);
            if (!full) {
              full = checkDecoded(await decodeSerialized(texture2));
              decodedTextureCache.set(texture2, full);
            }
            const left = Math.max(0, Math.round(rect.x || 0));
            const top = Math.max(0, full.height - Math.round(rect.y || 0) - rh);
            if (left + rw <= full.width && top + rh <= full.height) {
              const rgba = new Uint8Array(rw * rh * 4);
              for (let y = 0; y < rh; y++) {
                const from = ((top + y) * full.width + left) * 4;
                rgba.set(full.rgba.subarray(from, from + rw * 4), y * rw * 4);
              }
              return { rgba, width: rw, height: rh };
            }
          }
        }
      }
    } catch (e) {
    }
    return checkDecoded(await decodeSerialized(asset));
  }
  async function resolve(kind, name) {
    if (kind === "voice") {
      const v = await resolveVoice(name);
      return v || new Response("", { status: 404 });
    }
    await ensureIndex();
    const list = candidates(name, kind);
    let last = null;
    for (const bundle of list) {
      const entry = BY_NAME.get(bundle);
      const url = GH_RAW + "/" + (entry?.folder || "Basic") + "/" + bundle;
      try {
        const r = await fetch(url, { cache: "no-cache" });
        if (!r.ok) {
          last = new Error("HTTP " + r.status);
          continue;
        }
        const bytes = new Uint8Array(await r.arrayBuffer());
        let env;
        try {
          env = load(bytes);
        } catch (e) {
          last = e;
          continue;
        }
        const asset = findAsset(env, name, kind);
        if (!asset) {
          last = new Error("asset no encontrado");
          continue;
        }
        const audio = kind === "bgm" || kind === "se" || kind === "voice";
        if (audio) {
          const raw = asset.data?.audioData;
          if (!raw || !raw.length) {
            last = new Error("AudioClip vacio");
            continue;
          }
          const arr = new Uint8Array(raw.buffer || raw, raw.byteOffset || 0, raw.byteLength);
          return new Response(arr, {
            status: 200,
            headers: { "Content-Type": "audio/mp4" }
          });
        }
        await ensureTexture2();
        const decoded = kind === "actor" && asset.typeName === "Sprite" ? await decodeActorSprite(asset, env) : checkDecoded(await decodeSerialized(asset));
        const { rgba, width, height } = decoded;
        const png = encodePng({ data: rgba, width, height });
        const pngBytes = new Uint8Array(png.buffer || png, png.byteOffset || 0, png.byteLength);
        return new Response(pngBytes, { status: 200, headers: PNG_HEADERS });
      } catch (e) {
        last = e;
      }
    }
    return new Response("", { status: 404 });
  }
  var PRELOAD_TAGS = [
    [/^<BG>\s*([^,\s]+)/i, "bg"],
    [/^<EV>\s*([^,\s]+)/i, "ev"],
    [/^<ACTOR>[^,]*,\s*([^,\s]+)/i, "actor"],
    [/^<SPINE>\s*([^,\s]+)\s*,\s*IN/i, "spine"],
    [/^<BGM_PLAY>\s*([^,\s]+)/i, "bgm"],
    [/^<(?:BG_)?VOICE_PLAY>\s*([^,\s]+)/i, "voice"],
    [/^<SE_PLAY>\s*([^,\s]+)/i, "se"]
  ];
  async function preloadStream(code) {
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctrl) {
        const emit = (obj) => ctrl.enqueue(enc.encode("data: " + JSON.stringify(obj) + "\n"));
        try {
          await ensureScriptIndex();
          const meta = scriptIndex.get(code);
          const found = new Map(PRELOAD_TAGS.map(([, k]) => [k, /* @__PURE__ */ new Set()]));
          if (!meta) throw new Error("escena no encontrada");
          const infos = scriptBundleInfos();
          const info = infos.find((b) => b.bundle === meta.bundle) || infos.find((b) => b.group === meta.group);
          const { byName } = await getScriptEnv(info);
          const script = pickScript(byName.get(code));
          if (!script) throw new Error("guion no encontrado");
          const text = String(script.data?.text || "");
          const transitions = /* @__PURE__ */ new Set();
          for (const line2 of text.split(/\r?\n/)) {
            const s = line2.trim();
            const mt = /^<TRANSITION>\s*([^,\s]+)\s*,\s*(IN|OUT)/i.exec(s);
            if (mt) transitions.add(mt[1] + "_" + mt[2].toUpperCase());
            for (const [rx, kind] of PRELOAD_TAGS) {
              const m = rx.exec(s);
              if (m) {
                found.get(kind).add(m[1].trim());
                break;
              }
            }
          }
          let total = 0;
          for (const [, set] of found) total += Math.min(set.size, 60);
          total += transitions.size;
          if (!total) total = 1;
          let done = 0;
          for (const [kind, set] of found) {
            if (kind === "voice") continue;
            for (const name of [...set].slice(0, kind === "ev" ? 16 : 60)) {
              let urls;
              if (kind === "spine") {
                urls = ["/api/spine?" + new URLSearchParams({ name })];
              } else if (kind === "ev") {
                const ev = await resolveEVLayers(name);
                if (ev && ev.available && ev.layers.length) {
                  urls = [
                    "/api/evlayers?" + new URLSearchParams({ name }),
                    ...ev.layers.map((l) => "/api/evsprite?" + new URLSearchParams({
                      bundle: ev.bundle,
                      sprite: l.sprite
                    }))
                  ];
                } else {
                  urls = ["/api/blob?" + new URLSearchParams({ kind, name })];
                }
              } else {
                urls = ["/api/blob?" + new URLSearchParams({ kind, name })];
              }
              emit({
                event: "asset",
                pct: Math.round(100 * done / total),
                label: kind + ": " + name,
                name,
                urls
              });
              done++;
            }
          }
          for (const name of [...found.get("voice")].slice(0, 500)) {
            emit({
              event: "asset",
              pct: Math.round(100 * done / total),
              label: "voz: " + name,
              name,
              urls: ["/api/blob?" + new URLSearchParams({ kind: "voice", name })]
            });
            done++;
          }
          for (const tcode of transitions) {
            const [c, d] = tcode.split(/_(?=[^_]*$)/);
            emit({
              event: "asset",
              pct: Math.round(100 * done / total),
              label: "transicion: " + tcode,
              name: tcode,
              urls: ["/api/transitionmask?" + new URLSearchParams({ code: c || tcode, dir: d || "IN" })]
            });
            done++;
          }
          emit({
            event: "done",
            pct: 100,
            total: done,
            result: {
              available: true,
              code,
              urls: [],
              byType: Object.fromEntries([...found].map(([k, v]) => [k, v.size])),
              voice: found.get("voice").size,
              voiceOk: found.get("voice").size,
              spine: [...found.get("spine")],
              newFiles: 0,
              total: done,
              missing: {},
              static: false
            }
          });
          ctrl.close();
        } catch (err2) {
          emit({ event: "error", error: String(err2?.message || err2) });
          ctrl.close();
        }
      }
    });
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache"
      }
    });
  }
  async function resolveSpine(name) {
    const empty = { available: false, name, pages: [], skeletons: [], clips: [], animMap: {} };
    await ensureIndex();
    const list = candidates(name, "spine").slice(0, 6);
    for (const bundle of list) {
      const entry = BY_NAME.get(bundle);
      const url = GH_RAW + "/" + (entry?.folder || "Basic") + "/" + bundle;
      let env;
      try {
        const r = await fetch(url, { cache: "no-cache" });
        if (!r.ok) continue;
        env = load(new Uint8Array(await r.arrayBuffer()));
      } catch (e) {
        continue;
      }
      const texts = {}, texs = {}, clips = [];
      for (const a of env.assets()) {
        try {
          if (a.typeName === "TextAsset") {
            let raw = a.data?.bytes;
            if (raw == null) raw = a.data?.text;
            if (typeof raw === "string") raw = new TextEncoder().encode(raw);
            if (raw && raw.length) texts[a.name] = new Uint8Array(raw.buffer || raw, raw.byteOffset || 0, raw.byteLength);
          } else if (a.typeName === "Texture2D") {
            texs[a.name] = a;
          } else if (a.typeName === "AnimationClip") {
            clips.push(a.name);
          }
        } catch (e) {
        }
      }
      const atlases = {}, skels = {};
      for (const [k, v] of Object.entries(texts)) {
        if (/\.atlas$/i.test(k)) atlases[k] = v;
        else if (/\.skel$/i.test(k)) skels[k] = v;
      }
      if (!Object.keys(atlases).length || !Object.keys(skels).length) continue;
      const prefix = SCOPE + "__spine__/" + encodeURIComponent(name) + "/";
      const atlasMap = {};
      for (const [aname, abytes] of Object.entries(atlases)) {
        const tag = aname.replace(/\.atlas$/i, "");
        const pages = [];
        const txt = new TextDecoder("utf-8", { fatal: false }).decode(abytes);
        for (const m of txt.matchAll(/^\s*(\S+\.png)\s*$/gm)) {
          const page = m[1], stem = page.replace(/\.png$/i, "");
          const tex = texs[stem] || texs[stem + "_mosaic"];
          if (!tex) continue;
          try {
            await ensureTexture2();
            const { rgba, width, height } = checkDecoded(await decodeSerialized(tex));
            const png = encodePng({ data: rgba, width, height });
            const fname = tag + "_" + page;
            const fkey = name + "/" + fname;
            spineFiles.set(fkey, new Uint8Array(png.buffer || png, png.byteOffset || 0, png.byteLength));
            pages.push({ name: fname, url: prefix + encodeURIComponent(fname), atlasName: page });
          } catch (e) {
          }
        }
        const akey = name + "/" + tag + ".atlas.txt";
        spineFiles.set(akey, abytes);
        atlasMap[tag.toLowerCase()] = { url: prefix + encodeURIComponent(tag + ".atlas.txt"), pages };
      }
      if (!Object.values(atlasMap).some((a) => a.pages.length)) continue;
      const skeletons = [];
      for (const [skname, data] of Object.entries(skels)) {
        const stem = skname.replace(/\.skel$/i, "").toLowerCase();
        const a = atlasMap[stem] || Object.values(atlasMap)[0];
        spineFiles.set(name + "/" + skname, data);
        skeletons.push({
          name: skname,
          url: prefix + encodeURIComponent(skname),
          atlas: a.url,
          pages: a.pages
        });
      }
      const animMap = {};
      for (const clip of clips) {
        const hit = skeletons.find((s) => {
          const d = new TextDecoder("utf-8", { fatal: false }).decode(spineFiles.get(name + "/" + s.name));
          return d.toLowerCase().includes(clip.toLowerCase());
        }) || skeletons.find((s) => new RegExp("_" + (clip.match(/(\d+)$/)?.[1] || "") + "\\.skel$", "i").test(s.name));
        if (hit) animMap[clip] = hit.name;
        else if (skeletons.length === 1) animMap[clip] = skeletons[0].name;
      }
      return {
        name,
        bundle,
        prefab: name,
        atlas: skeletons[0].atlas,
        pages: skeletons[0].pages,
        skeletons,
        clips: [...new Set(clips)],
        animMap,
        available: true
      };
    }
    return empty;
  }
  var evenPx = (n) => n % 2 ? n + 1 : n;
  function pptrId(ref) {
    if (!ref) return null;
    const raw = ref.m_PathID != null ? ref.m_PathID : ref.pathId;
    if (raw == null) return null;
    const s = String(raw);
    return s === "0" ? null : s;
  }
  async function resolveActor(imageName) {
    const empty = { available: false, image: imageName, pages: [], variants: {} };
    const stem = String(imageName).replace(/_r18$/i, "");
    const probe = /[a-z]$/.test(stem) ? stem.replace(/[a-z]$/, "") : stem;
    await ensureIndex();
    const list = [];
    for (const n of [imageName, stem, probe]) {
      for (const b of candidates(n, "chr")) if (!list.includes(b)) list.push(b);
    }
    for (const bundle of list.slice(0, 8)) {
      const entry = BY_NAME.get(bundle);
      const url = GH_RAW + "/" + (entry?.folder || "Basic") + "/" + bundle;
      let env;
      try {
        const r = await fetch(url, { cache: "no-cache" });
        if (!r.ok) continue;
        env = load(new Uint8Array(await r.arrayBuffer()));
      } catch (err2) {
        continue;
      }
      const gos = {}, trs = {}, sprByName = {}, texById = {};
      for (const a of env.assets()) {
        const id = String(a.pathId);
        try {
          if (a.typeName === "GameObject") gos[id] = a.data;
          else if (a.typeName === "Transform") trs[id] = a.data;
          else if (a.typeName === "Sprite") sprByName[a.name] = a;
          else if (a.typeName === "Texture2D") texById[id] = a;
        } catch (err2) {
        }
      }
      const bboxCache = /* @__PURE__ */ new Map();
      async function spriteBBoxBottom(sa) {
        const key = String(sa.pathId);
        if (bboxCache.has(key)) return bboxCache.get(key);
        let bottom = 0;
        try {
          const d = sa.data || {};
          const r = d.rect || { x: 0, y: 0, width: 0, height: 0 };
          const pid = String(d.renderData?.texture?.m_PathID ?? "");
          const ta = texById[pid];
          if (ta) {
            await ensureTexture2();
            const { rgba, width, height } = checkDecoded(await decodeSerialized(ta));
            const left = Math.max(0, Math.round(r.x || 0));
            const rh = Math.round(r.height || 0);
            const top = Math.max(0, height - Math.round(r.y || 0) - rh);
            for (let y = 0; y < rh; y++) {
              const yy = top + y;
              if (yy >= height) break;
              for (let x2 = 0; x2 < Math.round(r.width || 0); x2++) {
                const xx = left + x2;
                if (xx >= width) break;
                if (rgba[(yy * width + xx) * 4 + 3] > 0) {
                  bottom = y + 1;
                  break;
                }
              }
            }
          }
        } catch (err2) {
        }
        if (!bottom) bottom = Math.round(sa.data?.rect?.height || 0);
        bboxCache.set(key, bottom);
        return bottom;
      }
      const tByGo = {};
      for (const [tid, tr] of Object.entries(trs)) {
        const g = pptrId(tr.gameObject);
        if (g) tByGo[g] = tid;
      }
      const roots = Object.entries(tByGo).filter(([, tid]) => !pptrId(trs[tid].father)).map(([g]) => g);
      if (!roots.length) continue;
      let root = roots.find((g) => gos[g] && gos[g].name === imageName);
      if (!root) root = roots.find((g) => gos[g] && gos[g].name === probe);
      if (!root) root = roots.find((g) => gos[g] && gos[g].name === stem);
      if (!root) root = roots[0];
      const rootTr = trs[tByGo[root]];
      if (!rootTr) continue;
      const variants = {};
      const collect = async (goid, ax, ay, bucket) => {
        const tid = tByGo[goid];
        const tr = tid ? trs[tid] : null;
        if (tr && tr.localPosition) {
          ax += Number(tr.localPosition.x || 0);
          ay += Number(tr.localPosition.y || 0);
        }
        const nm = gos[goid] ? gos[goid].name : null;
        const isLeaf = !tr || !(tr.children || []).length;
        const sd = nm && isLeaf ? sprByName[nm] : null;
        if (sd) {
          const rc = (sd.data || {}).rect || { width: 0, height: 0 };
          const bboxBottom = await spriteBBoxBottom(sd);
          bucket.push({
            sprite: nm,
            x: Math.round(ax * 100) / 100,
            y: Math.round(ay * 100) / 100,
            w: evenPx(rc.width || 0),
            h: evenPx(rc.height || 0),
            spriteW: rc.width || 0,
            spriteH: rc.height || 0,
            widgetW: evenPx(rc.width || 0),
            widgetH: evenPx(rc.height || 0),
            bboxBottom,
            depth: 0,
            url: SCOPE + "__bundle__/actor/" + encodeURIComponent(nm)
          });
        }
        if (tr) {
          for (const ch of tr.children || []) {
            const ct = pptrId(ch);
            if (!ct) continue;
            await collect(pptrId(trs[ct] ? trs[ct].gameObject : null), ax, ay, bucket);
          }
        }
      };
      for (const ch of rootTr.children || []) {
        const ct = pptrId(ch);
        if (!ct) continue;
        const gid = pptrId(trs[ct] ? trs[ct].gameObject : null);
        const vname = gos[gid] ? gos[gid].name : null;
        if (!vname) continue;
        const bucket = [];
        await collect(gid, 0, 0, bucket);
        if (!bucket.length) continue;
        bucket.sort((p, q) => q.h - p.h);
        bucket.forEach((l, i2) => {
          l.depth = i2;
        });
        variants[vname] = bucket;
      }
      if (!Object.keys(variants).length) continue;
      const bases = [];
      for (const layers of Object.values(variants)) {
        if (layers.length) bases.push(layers[0]);
      }
      const base = bases.length ? bases.reduce((p, q) => q.h > p.h ? q : p) : null;
      const multi = 1;
      return {
        available: true,
        image: imageName,
        prefab: probe,
        bundle,
        multi,
        base,
        variants
      };
    }
    return empty;
  }
  var evSpriteCache = /* @__PURE__ */ new Map();
  var evLayerCache = /* @__PURE__ */ new Map();
  var bundleEnvCache = /* @__PURE__ */ new Map();
  async function fetchBundleEnv(bundle) {
    if (bundleEnvCache.has(bundle)) return bundleEnvCache.get(bundle);
    const entry = BY_NAME.get(bundle);
    const url = GH_RAW + "/" + (entry?.folder || "Basic") + "/" + bundle;
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) return null;
    const env = load(new Uint8Array(await r.arrayBuffer()));
    bundleEnvCache.set(bundle, env);
    return env;
  }
  async function resolveEVSprite(bundle, sprite) {
    const key = bundle + "/" + sprite;
    if (evSpriteCache.has(key)) {
      const cached = evSpriteCache.get(key);
      return cached ? new Response(cached, { status: 200, headers: PNG_HEADERS }) : new Response("", { status: 404 });
    }
    await ensureIndex();
    let bytes = null;
    try {
      const env = await fetchBundleEnv(bundle);
      if (env) {
        const asset = [...env.assets()].find((a) => a.typeName === "Sprite" && a.name === sprite);
        if (asset) {
          const img = checkDecoded(await decodeActorSprite(asset, env));
          const png = encodePng({ data: img.rgba, width: img.width, height: img.height });
          bytes = new Uint8Array(png.buffer || png, png.byteOffset || 0, png.byteLength);
        }
      }
    } catch (err2) {
      evSpriteCache.delete(key);
      return new Response("", { status: 503 });
    }
    if (!bytes) {
      evSpriteCache.set(key, null);
      return new Response("", { status: 404 });
    }
    evSpriteCache.set(key, bytes);
    return new Response(bytes, { status: 200, headers: PNG_HEADERS });
  }
  async function resolveEVLayers(name) {
    if (evLayerCache.has(name)) return evLayerCache.get(name);
    const empty = { available: false, name, layers: [] };
    await ensureIndex();
    const stem = String(name || "").replace(/_r18$/i, "");
    const prefab = /[a-z]$/.test(stem) ? stem.replace(/[a-z]$/, "") : stem;
    for (const bundle of candidates(name, "ev").slice(0, 8)) {
      let env;
      try {
        env = await fetchBundleEnv(bundle);
      } catch (err2) {
        continue;
      }
      if (!env) continue;
      const gos = {}, trs = {}, widgets = {}, sprites = {};
      for (const a of env.assets()) {
        const id = String(a.pathId);
        try {
          if (a.typeName === "GameObject") gos[id] = a.data;
          else if (a.typeName === "Transform" || a.typeName === "RectTransform") trs[id] = a.data;
          else if (a.typeName === "Sprite") {
            const r = a.data?.rect || { width: 0, height: 0 };
            sprites[id] = { name: a.name, w: Math.round(r.width || 0), h: Math.round(r.height || 0) };
          } else if (a.typeName === "MonoBehaviour") {
            const d = a.data || {}, f2 = d.fields || {};
            if (f2.mDepth != null && f2.mSprite != null) {
              widgets[String(pptrId(d.gameObject))] = f2;
            }
          }
        } catch (err2) {
        }
      }
      const tByGo = {};
      for (const [tid, tr] of Object.entries(trs)) {
        const g = pptrId(tr.gameObject);
        if (g) tByGo[g] = tid;
      }
      const roots = Object.entries(tByGo).filter(([, tid]) => !pptrId(trs[tid].father)).map(([g]) => g);
      const root = roots.find((g) => gos[g] && gos[g].name === prefab) || roots[0];
      if (!root) continue;
      const rootTr = trs[tByGo[root]];
      const direct = [];
      if (rootTr) {
        for (const ch of rootTr.children || []) {
          const ct = trs[String(ch.m_PathID)];
          if (ct) direct.push(String(pptrId(ct.gameObject)));
        }
      }
      const variant = direct.find((g) => gos[g] && gos[g].name === name) || Object.keys(gos).find((g) => gos[g] && gos[g].name === name);
      if (!variant) continue;
      const layers = [];
      const collect = (goid, ax, ay) => {
        const tr = trs[tByGo[goid]];
        if (tr && tr.localPosition) {
          ax += Number(tr.localPosition.x || 0);
          ay += Number(tr.localPosition.y || 0);
        }
        const w = widgets[goid];
        if (w) {
          const sp = sprites[String(pptrId(w.mSprite))];
          if (sp) {
            const ww = Number(w.mWidth) || 0, wh = Number(w.mHeight) || 0;
            const near2 = Math.abs(ww - sp.w) <= 4 && Math.abs(wh - sp.h) <= 4;
            const lw = near2 && ww && wh ? ww : sp.w;
            const lh = near2 && ww && wh ? wh : sp.h;
            layers.push({
              sprite: sp.name,
              x: Math.round(ax * 100) / 100,
              y: Math.round(ay * 100) / 100,
              w: lw,
              h: lh,
              spriteW: sp.w,
              spriteH: sp.h,
              widgetW: ww,
              widgetH: wh,
              depth: Number(w.mDepth) || 0,
              url: SCOPE + "__evsprite__/" + encodeURIComponent(bundle) + "/" + encodeURIComponent(sp.name)
            });
          }
        }
        if (tr) {
          for (const ch of tr.children || []) {
            const ct = trs[String(ch.m_PathID)];
            if (ct) collect(String(pptrId(ct.gameObject)), ax, ay);
          }
        }
      };
      collect(variant, 0, 0);
      if (!layers.length) continue;
      layers.sort((p, q) => p.depth - q.depth);
      const base = layers.filter((l) => l.depth === layers[0].depth).reduce((p, q) => q.w * q.h > p.w * p.h ? q : p);
      const band = base.w < 1280 ? Math.max(0, Math.floor((1280 - base.w) / 2)) : 0;
      const manifest = {
        available: true,
        name,
        prefab,
        bundle,
        layers,
        base: { w: base.w, h: base.h },
        band
      };
      evLayerCache.set(name, manifest);
      return manifest;
    }
    evLayerCache.set(name, empty);
    return empty;
  }
  self.addEventListener("fetch", (e) => {
    const url = e.request.url;
    const am = url.match(ACTOR_MANIFEST_RE);
    if (am) {
      e.respondWith((async () => {
        try {
          const m2 = await resolveActor(decodeURIComponent(am[1]));
          return new Response(JSON.stringify(m2), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        } catch (err2) {
          return new Response(JSON.stringify({
            available: false,
            variants: {},
            pages: []
          }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      })());
      return;
    }
    const elf = url.match(EV_LAYERS_RE);
    if (elf) {
      e.respondWith((async () => {
        try {
          const m2 = await resolveEVLayers(decodeURIComponent(elf[1]));
          return new Response(JSON.stringify(m2), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        } catch (err2) {
          return new Response(JSON.stringify({
            available: false,
            name: "",
            layers: []
          }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      })());
      return;
    }
    const esf = url.match(EV_SPRITE_RE);
    if (esf) {
      e.respondWith((async () => {
        try {
          return await resolveEVSprite(decodeURIComponent(esf[1]), decodeURIComponent(esf[2]));
        } catch (err2) {
          return new Response("", { status: 404 });
        }
      })());
      return;
    }
    const smf = url.match(SPINE_MANIFEST_RE);
    if (smf) {
      e.respondWith((async () => {
        try {
          const m2 = await resolveSpine(decodeURIComponent(smf[1]));
          return new Response(JSON.stringify(m2), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        } catch (err2) {
          return new Response(JSON.stringify({
            available: false,
            name: "",
            pages: [],
            skeletons: [],
            clips: [],
            animMap: {}
          }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      })());
      return;
    }
    const sf = url.match(SPINE_RE);
    if (sf) {
      const fkey = decodeURIComponent(sf[1]) + "/" + decodeURIComponent(sf[2]);
      const data = spineFiles.get(fkey);
      e.respondWith(data ? new Response(data, { status: 200 }) : new Response("", { status: 404 }));
      return;
    }
    const pm = url.match(PRELOAD_STREAM_RE);
    if (pm) {
      e.respondWith((async () => {
        try {
          return await preloadStream(decodeURIComponent(pm[1]));
        } catch (err2) {
          const enc = new TextEncoder();
          const body = "data: " + JSON.stringify({
            event: "done",
            pct: 100,
            total: 0,
            result: { available: false, code: "", urls: [], missing: {}, static: true }
          }) + "\n\n";
          return new Response(enc.encode(body), {
            status: 200,
            headers: { "Content-Type": "text/event-stream" }
          });
        }
      })());
      return;
    }
    if (STORY_RE.test(url)) {
      e.respondWith((async () => {
        try {
          return new Response(JSON.stringify(await getStoryOrder()), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        } catch (err2) {
          return new Response("[]", {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      })());
      return;
    }
    const mk = url.match(MASK_RE);
    if (mk) {
      e.respondWith((async () => {
        let png = null;
        try {
          png = await transitionMask(mk[1], mk[2]);
        } catch (err2) {
        }
        return new Response(png || MASK_FALLBACK, { status: 200, headers: PNG_HEADERS });
      })());
      return;
    }
    const sm = url.match(SCENE_RE);
    if (sm) {
      const code = decodeURIComponent(sm[1]);
      e.respondWith((async () => {
        await ensureScriptIndex();
        const meta = scriptIndex.get(code);
        if (!meta) return new Response("", { status: 404 });
        const infos = scriptBundleInfos();
        const info = infos.find((b) => b.bundle === meta.bundle) || infos.find((b) => b.group === meta.group);
        const { byName } = await getScriptEnv(info);
        const script = pickScript(byName.get(code));
        if (!script) return new Response("", { status: 404 });
        return new Response(JSON.stringify(scenePayload(code, meta, script)), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      })());
      return;
    }
    if (SCENES_RE.test(url)) {
      e.respondWith((async () => {
        await ensureScriptIndex();
        const out = {};
        for (const [code, meta] of scriptIndex) {
          out[code] = { group: meta.group, r18: meta.r18 };
        }
        return new Response(JSON.stringify(out), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      })());
      return;
    }
    if (STATUS_RE.test(url)) {
      e.respondWith((async () => {
        await ensureIndex();
        await ensureScriptIndex();
        return new Response(JSON.stringify({
          scenes: scriptIndex.size,
          bundles: ENTRIES.length,
          cachedBundles: 0,
          cdn: VOICE_CDN,
          static: true
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      })());
      return;
    }
    const m = url.match(BUNDLE_PREFIX);
    if (!m) return;
    let kind, name;
    try {
      kind = decodeURIComponent(m[1]);
      name = decodeURIComponent(m[2].split("?")[0]);
    } catch (err2) {
      return;
    }
    e.respondWith((async () => withRange(e.request, await resolve(kind, name)))());
  });
})();
/*! Bundled license information:

lzma1/lib/index.js:
  (**
   * @license
   * Copyright Filip Seman
   * SPDX-License-Identifier: MIT
   *)
*/

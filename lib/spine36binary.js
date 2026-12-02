/* ---------------------------------------------------------------------------
 * Lector de skeletons binarios de Spine 3.6 (formato con strings inline).
 *
 * Los EV animados del juego se exportaron con Spine 3.6.34. Los runtimes
 * spine-ts de esa rama solo traen SkeletonJson, y los lectores binarios de
 * 3.8+ usan tabla de strings / campos nuevos, asi que no pueden leerlos.
 * Este modulo es un port directo de `spine-csharp/3.6/SkeletonBinary.cs`
 * sobre las clases de datos del runtime spine-ts 3.8 (mismo modelo, enums
 * numericos identicos). Debe cargarse DESPUES de spine-canvas.js.
 * ------------------------------------------------------------------------- */
(function (global) {
  var S = global.spine;
  if (!S) throw new Error('spine36binary.js requiere spine-canvas.js');

  var SLOT_ATTACHMENT = 0, SLOT_COLOR = 1, SLOT_TWO_COLOR = 2;
  var BONE_ROTATE = 0, BONE_TRANSLATE = 1, BONE_SCALE = 2, BONE_SHEAR = 3;
  var IK_CONSTRAINT = 0;
  var PATH_POSITION = 0, PATH_SPACING = 1, PATH_MIX = 2;
  var CURVE_STEPPED = 1, CURVE_BEZIER = 2;

  function BinaryInput(data) {
    this.d = data instanceof Uint8Array ? data : new Uint8Array(data);
    this.i = 0;
    this.dec = new TextDecoder('utf-8');
  }
  BinaryInput.prototype.byte = function () {
    if (this.i >= this.d.length) throw new Error('EOF en skeleton binario');
    return this.d[this.i++];
  };
  BinaryInput.prototype.sbyte = function () {
    var v = this.byte(); return v > 127 ? v - 256 : v;
  };
  BinaryInput.prototype.boolean = function () { return this.byte() !== 0; };
  BinaryInput.prototype.varint = function (positive) {
    var b = this.byte(), r = b & 0x7f;
    if (b & 0x80) {
      b = this.byte(); r |= (b & 0x7f) << 7;
      if (b & 0x80) {
        b = this.byte(); r |= (b & 0x7f) << 14;
        if (b & 0x80) {
          b = this.byte(); r |= (b & 0x7f) << 21;
          if (b & 0x80) r |= (this.byte() & 0x7f) << 28;
        }
      }
    }
    return positive ? r : ((r >>> 1) ^ -(r & 1));
  };
  BinaryInput.prototype.int32 = function () {
    return (this.byte() << 24) | (this.byte() << 16) | (this.byte() << 8) | this.byte();
  };
  BinaryInput.prototype.float = function () {
    var b0 = this.byte(), b1 = this.byte(), b2 = this.byte(), b3 = this.byte();
    var u = ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
    var sign = (u >>> 31) ? -1 : 1, exp = (u >>> 23) & 0xff, frac = u & 0x7fffff;
    if (exp === 0xff) return frac ? NaN : sign * Infinity;
    if (exp === 0) return sign * Math.pow(2, -149) * frac;
    return sign * Math.pow(2, exp - 127) * (1 + frac / 8388608);
  };
  BinaryInput.prototype.string = function () {
    var n = this.varint(true);
    if (n === 0) return null;
    if (n === 1) return '';
    n--;
    var start = this.i;
    if (start + n > this.d.length) throw new Error('EOF leyendo string del skeleton');
    this.i += n;
    return this.dec.decode(this.d.subarray(start, start + n));
  };
  BinaryInput.prototype.floatArray = function (n, scale) {
    var a = S.Utils.newFloatArray(n);
    for (var i = 0; i < n; i++) a[i] = this.float() * scale;
    return a;
  };
  BinaryInput.prototype.shortArray = function () {
    var n = this.varint(true), a = S.Utils.newUint16Array
      ? S.Utils.newUint16Array(n) : new Array(n);
    for (var i = 0; i < n; i++) a[i] = (this.byte() << 8) | this.byte();
    return a;
  };

  function rgba(color, value) {
    var c = new S.Color();
    S.Color.rgba8888ToColor(c, value);
    return c;
  }

  function SkeletonBinary36(attachmentLoader) {
    this.attachmentLoader = attachmentLoader;
    this.scale = 1;
    this.linkedMeshes = [];
  }

  SkeletonBinary36.prototype.readVertices = function (input, vertexCount) {
    var scale = this.scale, length = vertexCount << 1;
    if (!input.boolean()) return { vertices: input.floatArray(length, scale), bones: null };
    var weights = [], bones = [];
    for (var i = 0; i < vertexCount; i++) {
      var boneCount = input.varint(true);
      bones.push(boneCount);
      for (var j = 0; j < boneCount; j++) {
        bones.push(input.varint(true));
        weights.push(input.float() * scale);
        weights.push(input.float() * scale);
        weights.push(input.float());
      }
    }
    return { vertices: null, bones: bones, _weights: weights };
  };

  SkeletonBinary36.prototype.readSkin = function (input, skeletonData, skinName, nonessential) {
    var slotCount = input.varint(true);
    if (slotCount === 0) return null;
    var skin = new S.Skin(skinName);
    for (var i = 0; i < slotCount; i++) {
      var slotIndex = input.varint(true);
      for (var ii = 0, nn = input.varint(true); ii < nn; ii++) {
        var name = input.string();
        var att = this.readAttachment(input, skeletonData, skin, slotIndex, name, nonessential);
        if (att) skin.setAttachment(slotIndex, name, att);
      }
    }
    return skin;
  };

  SkeletonBinary36.prototype.readAttachment = function (input, skeletonData, skin, slotIndex, attachmentName, nonessential) {
    var scale = this.scale, loader = this.attachmentLoader;
    var name = input.string();
    if (name === null) name = attachmentName;
    var type = input.byte();
    switch (type) {
      case 0: { // Region
        var path = input.string();
        var rotation = input.float(), x = input.float(), y = input.float();
        var scaleX = input.float(), scaleY = input.float();
        var width = input.float(), height = input.float(), color = input.int32();
        if (path === null) path = name;
        var region = loader.newRegionAttachment(skin, name, path);
        if (!region) return null;
        region.path = path;
        region.x = x * scale; region.y = y * scale;
        region.scaleX = scaleX; region.scaleY = scaleY; region.rotation = rotation;
        region.width = width * scale; region.height = height * scale;
        region.color = rgba(null, color);
        region.updateOffset();
        return region;
      }
      case 1: { // BoundingBox
        var vc = input.varint(true);
        var v = this.readVertices(input, vc);
        if (nonessential) input.int32();
        var box = loader.newBoundingBoxAttachment(skin, name);
        if (!box) return null;
        box.worldVerticesLength = vc << 1;
        box.vertices = finishVerts(v); box.bones = v.bones;
        return box;
      }
      case 2: { // Mesh
        var path2 = input.string(), color2 = input.int32(), vc2 = input.varint(true);
        var uvs = input.floatArray(vc2 << 1, 1);
        var triangles = input.shortArray();
        var v2 = this.readVertices(input, vc2);
        var hullLength = input.varint(true), edges = null, w = 0, h = 0;
        if (nonessential) { edges = input.shortArray(); w = input.float(); h = input.float(); }
        if (path2 === null) path2 = name;
        var mesh = loader.newMeshAttachment(skin, name, path2);
        if (!mesh) return null;
        mesh.path = path2; mesh.color = rgba(null, color2);
        mesh.bones = v2.bones; mesh.vertices = finishVerts(v2);
        mesh.worldVerticesLength = vc2 << 1;
        mesh.triangles = triangles; mesh.regionUVs = uvs;
        mesh.updateUVs();
        mesh.hullLength = hullLength << 1;
        if (nonessential) { mesh.edges = edges; mesh.width = w * scale; mesh.height = h * scale; }
        return mesh;
      }
      case 3: { // LinkedMesh
        var path3 = input.string(), color3 = input.int32();
        var skinName = input.string(), parent = input.string();
        var inheritDeform = input.boolean();
        var w3 = 0, h3 = 0;
        if (nonessential) { w3 = input.float(); h3 = input.float(); }
        if (path3 === null) path3 = name;
        var lm = loader.newMeshAttachment(skin, name, path3);
        if (!lm) return null;
        lm.path = path3; lm.color = rgba(null, color3);
        if (nonessential) { lm.width = w3 * scale; lm.height = h3 * scale; }
        this.linkedMeshes.push({ mesh: lm, skin: skinName, slotIndex: slotIndex,
          parent: parent, inheritDeform: inheritDeform });
        return lm;
      }
      case 4: { // Path
        var closed = input.boolean(), constantSpeed = input.boolean();
        var vc4 = input.varint(true), v4 = this.readVertices(input, vc4);
        var lengths = new Array(Math.floor(vc4 / 3));
        for (var i4 = 0; i4 < lengths.length; i4++) lengths[i4] = input.float() * scale;
        if (nonessential) input.int32();
        var pa = loader.newPathAttachment(skin, name);
        if (!pa) return null;
        pa.closed = closed; pa.constantSpeed = constantSpeed;
        pa.worldVerticesLength = vc4 << 1;
        pa.vertices = finishVerts(v4); pa.bones = v4.bones; pa.lengths = lengths;
        return pa;
      }
      case 5: { // Point
        var rot5 = input.float(), x5 = input.float(), y5 = input.float();
        if (nonessential) input.int32();
        var pt = loader.newPointAttachment(skin, name);
        if (!pt) return null;
        pt.x = x5 * scale; pt.y = y5 * scale; pt.rotation = rot5;
        return pt;
      }
      case 6: { // Clipping
        var endSlot = input.varint(true), vc6 = input.varint(true);
        var v6 = this.readVertices(input, vc6);
        if (nonessential) input.int32();
        var clip = loader.newClippingAttachment(skin, name);
        if (!clip) return null;
        clip.endSlot = skeletonData.slots[endSlot];
        clip.worldVerticesLength = vc6 << 1;
        clip.vertices = finishVerts(v6); clip.bones = v6.bones;
        return clip;
      }
    }
    return null;
  };

  function finishVerts(v) {
    if (!v._weights) return v.vertices;
    var a = S.Utils.newFloatArray(v._weights.length);
    for (var i = 0; i < v._weights.length; i++) a[i] = v._weights[i];
    return a;
  }

  SkeletonBinary36.prototype.readCurve = function (input, frameIndex, timeline) {
    switch (input.byte()) {
      case CURVE_STEPPED: timeline.setStepped(frameIndex); break;
      case CURVE_BEZIER:
        timeline.setCurve(frameIndex, input.float(), input.float(), input.float(), input.float());
        break;
    }
  };

  SkeletonBinary36.prototype.readAnimation = function (name, input, skeletonData) {
    var timelines = [], duration = 0, scale = this.scale;
    var i, n, ii, nn, j, k, frameIndex, frameCount, timeline, t;

    // Slot timelines
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var slotIndex = input.varint(true);
      for (ii = 0, nn = input.varint(true); ii < nn; ii++) {
        var timelineType = input.byte();
        frameCount = input.varint(true);
        if (timelineType === SLOT_ATTACHMENT) {
          timeline = new S.AttachmentTimeline(frameCount);
          timeline.slotIndex = slotIndex;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++)
            timeline.setFrame(frameIndex, input.float(), input.string());
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[frameCount - 1]);
        } else if (timelineType === SLOT_COLOR || timelineType === SLOT_TWO_COLOR) {
          var two = timelineType === SLOT_TWO_COLOR;
          timeline = two ? new S.TwoColorTimeline(frameCount) : new S.ColorTimeline(frameCount);
          timeline.slotIndex = slotIndex;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
            t = input.float();
            var c = input.int32(), r = ((c & 0xff000000) >>> 24) / 255,
                g = ((c & 0x00ff0000) >>> 16) / 255,
                b = ((c & 0x0000ff00) >>> 8) / 255, a = (c & 0xff) / 255;
            if (two) {
              var c2 = input.int32();
              timeline.setFrame(frameIndex, t, r, g, b, a,
                ((c2 & 0x00ff0000) >>> 16) / 255, ((c2 & 0x0000ff00) >>> 8) / 255, (c2 & 0xff) / 255);
            } else timeline.setFrame(frameIndex, t, r, g, b, a);
            if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
          }
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[(frameCount - 1) *
            (two ? S.TwoColorTimeline.ENTRIES : S.ColorTimeline.ENTRIES)]);
        }
      }
    }

    // Bone timelines
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var boneIndex = input.varint(true);
      for (ii = 0, nn = input.varint(true); ii < nn; ii++) {
        var bt = input.byte();
        frameCount = input.varint(true);
        if (bt === BONE_ROTATE) {
          timeline = new S.RotateTimeline(frameCount);
          timeline.boneIndex = boneIndex;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
            timeline.setFrame(frameIndex, input.float(), input.float());
            if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
          }
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[(frameCount - 1) * S.RotateTimeline.ENTRIES]);
        } else if (bt >= BONE_TRANSLATE && bt <= BONE_SHEAR) {
          var timelineScale = bt === BONE_TRANSLATE ? scale : 1;
          timeline = bt === BONE_SCALE ? new S.ScaleTimeline(frameCount)
            : bt === BONE_SHEAR ? new S.ShearTimeline(frameCount)
            : new S.TranslateTimeline(frameCount);
          timeline.boneIndex = boneIndex;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
            timeline.setFrame(frameIndex, input.float(),
              input.float() * timelineScale, input.float() * timelineScale);
            if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
          }
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[(frameCount - 1) * S.TranslateTimeline.ENTRIES]);
        }
      }
    }

    // IK timelines (3.6: time, mix, bendDirection; 3.8 anade softness/compress/stretch)
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var ikIndex = input.varint(true);
      frameCount = input.varint(true);
      timeline = new S.IkConstraintTimeline(frameCount);
      timeline.ikConstraintIndex = ikIndex;
      for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
        var ikTime = input.float(), mix = input.float(), bend = input.sbyte();
        timeline.setFrame(frameIndex, ikTime, mix, 0, bend, false, false);
        if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
      }
      timelines.push(timeline);
      duration = Math.max(duration, timeline.frames[(frameCount - 1) * S.IkConstraintTimeline.ENTRIES]);
    }

    // Transform constraint timelines
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var tcIndex = input.varint(true);
      frameCount = input.varint(true);
      timeline = new S.TransformConstraintTimeline(frameCount);
      timeline.transformConstraintIndex = tcIndex;
      for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
        timeline.setFrame(frameIndex, input.float(), input.float(), input.float(),
          input.float(), input.float());
        if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
      }
      timelines.push(timeline);
      duration = Math.max(duration, timeline.frames[(frameCount - 1) * S.TransformConstraintTimeline.ENTRIES]);
    }

    // Path constraint timelines
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var pcIndex = input.varint(true);
      var pcData = skeletonData.pathConstraints[pcIndex];
      for (ii = 0, nn = input.varint(true); ii < nn; ii++) {
        var pt2 = input.sbyte();
        frameCount = input.varint(true);
        if (pt2 === PATH_POSITION || pt2 === PATH_SPACING) {
          var pcScale = 1;
          if (pt2 === PATH_SPACING) {
            timeline = new S.PathConstraintSpacingTimeline(frameCount);
            if (pcData.spacingMode === S.SpacingMode.Length || pcData.spacingMode === S.SpacingMode.Fixed) pcScale = scale;
          } else {
            timeline = new S.PathConstraintPositionTimeline(frameCount);
            if (pcData.positionMode === S.PositionMode.Fixed) pcScale = scale;
          }
          timeline.pathConstraintIndex = pcIndex;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
            timeline.setFrame(frameIndex, input.float(), input.float() * pcScale);
            if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
          }
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[(frameCount - 1) * S.PathConstraintPositionTimeline.ENTRIES]);
        } else if (pt2 === PATH_MIX) {
          timeline = new S.PathConstraintMixTimeline(frameCount);
          timeline.pathConstraintIndex = pcIndex;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
            var mixTime = input.float();
            timeline.setFrame(frameIndex, mixTime, input.float(), input.float());
            if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
          }
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[(frameCount - 1) * S.PathConstraintMixTimeline.ENTRIES]);
        }
      }
    }

    // Deform timelines
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var skin = skeletonData.skins[input.varint(true)];
      for (ii = 0, nn = input.varint(true); ii < nn; ii++) {
        var dSlot = input.varint(true);
        for (k = 0, j = input.varint(true); k < j; k++) {
          var attachment = skin.getAttachment(dSlot, input.string());
          var weighted = attachment.bones != null;
          var verts = attachment.vertices;
          var deformLength = weighted ? Math.floor(verts.length / 3 * 2) : verts.length;
          frameCount = input.varint(true);
          timeline = new S.DeformTimeline(frameCount);
          timeline.slotIndex = dSlot;
          timeline.attachment = attachment;
          for (frameIndex = 0; frameIndex < frameCount; frameIndex++) {
            var time = input.float(), deform, end = input.varint(true);
            if (end === 0) {
              deform = weighted ? S.Utils.newFloatArray(deformLength) : verts;
            } else {
              deform = S.Utils.newFloatArray(deformLength);
              var start = input.varint(true);
              end += start;
              for (var v = start; v < end; v++) deform[v] = input.float() * scale;
              if (!weighted)
                for (var v2 = 0; v2 < deform.length; v2++) deform[v2] += verts[v2];
            }
            timeline.setFrame(frameIndex, time, deform);
            if (frameIndex < frameCount - 1) this.readCurve(input, frameIndex, timeline);
          }
          timelines.push(timeline);
          duration = Math.max(duration, timeline.frames[frameCount - 1]);
        }
      }
    }

    // Draw order
    var drawOrderCount = input.varint(true);
    if (drawOrderCount > 0) {
      timeline = new S.DrawOrderTimeline(drawOrderCount);
      var slotCount = skeletonData.slots.length;
      for (i = 0; i < drawOrderCount; i++) {
        var time2 = input.float(), offsetCount = input.varint(true);
        var drawOrder = new Array(slotCount);
        for (ii = slotCount - 1; ii >= 0; ii--) drawOrder[ii] = -1;
        var unchanged = new Array(slotCount - offsetCount);
        var originalIndex = 0, unchangedIndex = 0;
        for (ii = 0; ii < offsetCount; ii++) {
          var si = input.varint(true);
          while (originalIndex !== si) unchanged[unchangedIndex++] = originalIndex++;
          drawOrder[originalIndex + input.varint(true)] = originalIndex++;
        }
        while (originalIndex < slotCount) unchanged[unchangedIndex++] = originalIndex++;
        for (ii = slotCount - 1; ii >= 0; ii--)
          if (drawOrder[ii] === -1) drawOrder[ii] = unchanged[--unchangedIndex];
        timeline.setFrame(i, time2, drawOrder);
      }
      timelines.push(timeline);
      duration = Math.max(duration, timeline.frames[drawOrderCount - 1]);
    }

    // Events
    var eventCount = input.varint(true);
    if (eventCount > 0) {
      timeline = new S.EventTimeline(eventCount);
      for (i = 0; i < eventCount; i++) {
        var time3 = input.float();
        var eventData = skeletonData.events[input.varint(true)];
        var ev = new S.Event(time3, eventData);
        ev.intValue = input.varint(false);
        ev.floatValue = input.float();
        ev.stringValue = input.boolean() ? input.string() : eventData.stringValue;
        timeline.setFrame(i, ev);
      }
      timelines.push(timeline);
      duration = Math.max(duration, timeline.frames[eventCount - 1]);
    }

    skeletonData.animations.push(new S.Animation(name, timelines, duration));
  };

  SkeletonBinary36.prototype.readSkeletonData = function (binary) {
    var input = new BinaryInput(binary), scale = this.scale;
    var sd = new S.SkeletonData();
    sd.name = '';
    sd.hash = input.string();
    sd.version = input.string();
    sd.x = 0; sd.y = 0;
    sd.width = input.float();
    sd.height = input.float();
    var nonessential = input.boolean();
    if (nonessential) {
      sd.fps = input.float();
      sd.imagesPath = input.string();
    }

    // Bones
    var n = input.varint(true);
    for (var i = 0; i < n; i++) {
      var name = input.string();
      var parent = i === 0 ? null : sd.bones[input.varint(true)];
      var bd = new S.BoneData(i, name, parent);
      bd.rotation = input.float();
      bd.x = input.float() * scale; bd.y = input.float() * scale;
      bd.scaleX = input.float(); bd.scaleY = input.float();
      bd.shearX = input.float(); bd.shearY = input.float();
      bd.length = input.float() * scale;
      bd.transformMode = input.varint(true);
      bd.skinRequired = false;
      if (nonessential) input.int32();
      sd.bones.push(bd);
    }

    // Slots
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var slotName = input.string();
      var boneData = sd.bones[input.varint(true)];
      var sl = new S.SlotData(i, slotName, boneData);
      S.Color.rgba8888ToColor(sl.color, input.int32());
      var dark = input.int32();
      if (dark !== -1) {
        sl.darkColor = new S.Color();
        S.Color.rgb888ToColor(sl.darkColor, dark);
      }
      sl.attachmentName = input.string();
      sl.blendMode = input.varint(true);
      sd.slots.push(sl);
    }

    // IK constraints
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var ik = new S.IkConstraintData(input.string());
      ik.order = input.varint(true); ik.skinRequired = false;
      var m = input.varint(true);
      for (var j = 0; j < m; j++) ik.bones.push(sd.bones[input.varint(true)]);
      ik.target = sd.bones[input.varint(true)];
      ik.mix = input.float(); ik.softness = 0;
      ik.bendDirection = input.sbyte();
      ik.compress = false; ik.stretch = false; ik.uniform = false;
      sd.ikConstraints.push(ik);
    }

    // Transform constraints
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var tc = new S.TransformConstraintData(input.string());
      tc.order = input.varint(true); tc.skinRequired = false;
      m = input.varint(true);
      for (j = 0; j < m; j++) tc.bones.push(sd.bones[input.varint(true)]);
      tc.target = sd.bones[input.varint(true)];
      tc.local = input.boolean(); tc.relative = input.boolean();
      tc.offsetRotation = input.float();
      tc.offsetX = input.float() * scale; tc.offsetY = input.float() * scale;
      tc.offsetScaleX = input.float(); tc.offsetScaleY = input.float();
      tc.offsetShearY = input.float();
      tc.rotateMix = input.float(); tc.translateMix = input.float();
      tc.scaleMix = input.float(); tc.shearMix = input.float();
      sd.transformConstraints.push(tc);
    }

    // Path constraints
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var pc = new S.PathConstraintData(input.string());
      pc.order = input.varint(true); pc.skinRequired = false;
      m = input.varint(true);
      for (j = 0; j < m; j++) pc.bones.push(sd.bones[input.varint(true)]);
      pc.target = sd.slots[input.varint(true)];
      pc.positionMode = input.varint(true);
      pc.spacingMode = input.varint(true);
      pc.rotateMode = input.varint(true);
      pc.offsetRotation = input.float();
      pc.position = input.float();
      if (pc.positionMode === S.PositionMode.Fixed) pc.position *= scale;
      pc.spacing = input.float();
      if (pc.spacingMode === S.SpacingMode.Length || pc.spacingMode === S.SpacingMode.Fixed) pc.spacing *= scale;
      pc.rotateMix = input.float(); pc.translateMix = input.float();
      sd.pathConstraints.push(pc);
    }

    // Skins
    var def = this.readSkin(input, sd, 'default', nonessential);
    if (def) { sd.defaultSkin = def; sd.skins.push(def); }
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var sk = this.readSkin(input, sd, input.string(), nonessential);
      if (sk) sd.skins.push(sk);
    }

    // Linked meshes
    for (i = 0; i < this.linkedMeshes.length; i++) {
      var l = this.linkedMeshes[i];
      var skin = l.skin === null ? sd.defaultSkin : sd.findSkin(l.skin);
      if (!skin) throw new Error('Skin no encontrada: ' + l.skin);
      var parentMesh = skin.getAttachment(l.slotIndex, l.parent);
      if (!parentMesh) throw new Error('Mesh padre no encontrado: ' + l.parent);
      l.mesh.deformAttachment = l.inheritDeform ? parentMesh : l.mesh;
      l.mesh.setParentMesh(parentMesh);
      l.mesh.updateUVs();
    }
    this.linkedMeshes.length = 0;

    // Events
    n = input.varint(true);
    for (i = 0; i < n; i++) {
      var ed = new S.EventData(input.string());
      ed.intValue = input.varint(false);
      ed.floatValue = input.float();
      ed.stringValue = input.string();
      sd.events.push(ed);
    }

    // Animations
    n = input.varint(true);
    for (i = 0; i < n; i++) this.readAnimation(input.string(), input, sd);
    sd.audioPath = null;
    return sd;
  };

  S.SkeletonBinary36 = SkeletonBinary36;
  global.Spine36 = { SkeletonBinary36: SkeletonBinary36, BinaryInput: BinaryInput };
})(typeof window !== 'undefined' ? window : this);

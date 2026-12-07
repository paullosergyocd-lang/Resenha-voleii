package expo.modules.resenhavideo

import android.content.ContentValues
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaMuxer
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.ByteBuffer

class ResenhaVideoModule : Module() {
  private fun file(uri: String): File = File(Uri.parse(uri).path ?: throw IllegalArgumentException("Arquivo inválido"))
  override fun definition() = ModuleDefinition {
    Name("ResenhaVideo")
    AsyncFunction("duration") { uri: String ->
      val r = MediaMetadataRetriever()
      try {
        r.setDataSource(file(uri).absolutePath)
        (r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L) / 1000.0
      } finally { r.release() }
    }
    AsyncFunction("saveToGallery") { uri: String, title: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("Contexto indisponível")
      require(Build.VERSION.SDK_INT >= 29) { "Exportação requer Android 10 ou superior" }
      val source = file(uri)
      require(source.isFile && source.length() > 0)
      val resolver = context.contentResolver
      val values = ContentValues().apply {
        put(MediaStore.Video.Media.DISPLAY_NAME, title.replace(Regex("[^a-zA-Z0-9_-]"), "_") + ".mp4")
        put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
        put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/Resenha Volei")
        put(MediaStore.Video.Media.IS_PENDING, 1)
      }
      val target = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: throw IllegalStateException("Falha ao criar vídeo")
      try {
        resolver.openOutputStream(target)?.use { output -> source.inputStream().use { it.copyTo(output) } } ?: throw IllegalStateException("Falha ao abrir vídeo")
        resolver.update(target, ContentValues().apply { put(MediaStore.Video.Media.IS_PENDING, 0) }, null, null)
        target.toString()
      } catch (e: Exception) { resolver.delete(target, null, null); throw e }
    }
    AsyncFunction("trim") { source: String, output: String, start: Double, end: Double ->
      require(start >= 0 && end > start)
      val src = file(source)
      val dest = file(output)
      val extractor = MediaExtractor()
      var muxer: MediaMuxer? = null
      var started = false
      try {
        extractor.setDataSource(src.absolutePath)
        val videoIndex = (0 until extractor.trackCount).firstOrNull { extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true } ?: throw IllegalArgumentException("Vídeo sem imagem")
        val startUs = (start * 1000000).toLong()
        val endUs = (end * 1000000).toLong()
        extractor.selectTrack(videoIndex)
        extractor.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
        val origin = extractor.sampleTime
        require(origin >= 0 && origin < endUs)
        extractor.unselectTrack(videoIndex)
        val out = MediaMuxer(dest.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        muxer = out
        val map = mutableMapOf<Int, Int>()
        var maxBuffer = 1024 * 1024
        for (i in 0 until extractor.trackCount) {
          val format = extractor.getTrackFormat(i)
          val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
          if (!mime.startsWith("video/") && !mime.startsWith("audio/")) continue
          if (format.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) maxBuffer = maxOf(maxBuffer, format.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE))
          map[i] = out.addTrack(format)
          extractor.selectTrack(i)
        }
        val retriever = MediaMetadataRetriever()
        try { retriever.setDataSource(src.absolutePath); val rotation = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toIntOrNull() ?: 0; if (rotation in listOf(0,90,180,270)) out.setOrientationHint(rotation) } finally { retriever.release() }
        out.start(); started = true
        extractor.seekTo(origin, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
        val buffer = ByteBuffer.allocateDirect(maxBuffer.coerceAtLeast(8 * 1024 * 1024))
        val info = MediaCodec.BufferInfo()
        var samples = 0
        while (true) {
          val t = extractor.sampleTime
          val index = extractor.sampleTrackIndex
          if (t < 0 || index < 0 || t >= endUs) break
          if (t >= origin && map.containsKey(index)) {
            buffer.clear()
            val size = extractor.readSampleData(buffer, 0)
            if (size < 0) break
            val flags = if ((extractor.sampleFlags and MediaExtractor.SAMPLE_FLAG_SYNC) != 0) MediaCodec.BUFFER_FLAG_KEY_FRAME else 0
            info.set(0, size, t-origin, flags)
            out.writeSampleData(map.getValue(index), buffer, info)
            if(index == videoIndex) samples++
          }
          if (!extractor.advance()) break
        }
        require(samples > 0) { "Trecho sem imagem" }
        out.stop(); started = false
        output
      } catch (e: Exception) {
        if(started) { try { muxer?.stop() } catch (_: Exception) {} }
        dest.delete()
        throw e
      } finally { extractor.release(); muxer?.release() }
    }
  }
}

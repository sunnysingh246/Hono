import { Hono } from 'hono'
import { poweredBy } from 'hono/powered-by'
import { logger } from 'hono/logger'
import dbConnect from './db/connect'
import favYtVideoModel from './db/model'
import { isValidObjectId } from 'mongoose'
import { streamText } from 'hono/streaming'


const app = new Hono()

//middlewares
app.use(poweredBy())
app.use(logger())


//GET list
app.get('/', async (c) => {
  const documents = await favYtVideoModel.find()
  return c.json(
    documents.map((d) => d.toObject()), 200
  )
})

//Create document
app.post('/', async (c) => {
  const formData = await c.req.json()

  if (!formData.thumbnailUrl) delete formData.thumbnailUrl

  const favYtVideosObject = new favYtVideoModel(formData)

  try {
    const document = await favYtVideosObject.save()
    return c.json(document.toObject(), 201)
  } catch (error) {
    return c.json(
      (error as any)?.message || "Internal server error", 500
    )
  }
})

//View document by id
app.get('/:documentId', async (c) => {
  const id = c.req.param("documentId")

  if (!isValidObjectId(id)) return c.json("Invalid id", 400)
  const document = await favYtVideoModel.findById(id)
  if (!document) return c.json("Document not found", 404)
  return c.json(document.toObject(), 200)
})

app.get('/d/:documentId', async (c) => {
  const id = c.req.param("documentId")
  if (!isValidObjectId(id)) return c.json("Invalid Id", 400)

  const document = await favYtVideoModel.findById(id)
  if (!document) return c.json("Document not found", 404)
  return streamText(c, async (stream) => {
    stream.onAbort(() => {
      console.log("Aborted!")
    })
    for (let i = 0; i < document.description.length; i++) {
      await stream.write(document.description[i])
      await stream.sleep(1000)
    }
  })
})

app.patch("/:documentId", async (c) => {
  const id = c.req.param("documentId")

  if (!isValidObjectId(id)) return c.json("Invalid id", 400)
  const document = await favYtVideoModel.findById(id)
  if (!document) return c.json("Document not found", 404)

  const formData = await c.req.json()

  if (!formData.thumbnailUrl) delete formData.thumbnailUrl

  try {
    const updatedDocument = await favYtVideoModel.findByIdAndUpdate(
      id,
      formData,
      {
        new: true
      }
    )
    return c.json(updatedDocument?.toObject(), 200)
  } catch (error) {
    return c.json(
      (error as any)?.message || "Internal server error", 500
    )
  }
})

app.delete('/:documentId', async (c) => {
  const id = c.req.param("documentId")
  if (!isValidObjectId(id)) return c.json("Invalid id", 400)

  try {
    const deletedDocument = await favYtVideoModel.findByIdAndDelete(id)
    if (!deletedDocument) return c.json("Document not found", 404)
    return c.json(deletedDocument.toObject(), 200)
  } catch (error) {
    return c.json(
      (error as any)?.message || "Internal server error", 500
    )
  }
})

dbConnect().catch((err) => {
  app.get('/*', (c) => {
    return c.text(`Failed to connect with mongoDb: ${err.message}`, 500)
  })
})

app.onError((err, c) => {
  return c.text(`App error: ${err.message}`, 500)
})

export default app;

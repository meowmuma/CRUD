import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import db from '../db/index.js'

const doctorRoutes = new Hono()

const createDoctorSchema = z.object({
  Name: z.string().min(3),
  Specialty: z.string().optional(),
  Phone: z.string().min(9),
  Email: z.string().email().optional(),
  HireDate: z.string() // YYYY-MM-DD ปกติ
})

const updateDoctorSchema = createDoctorSchema.partial()

doctorRoutes.get('/', (c) => {
  const doctors = db.prepare('SELECT * FROM Doctor').all()
  return c.json(doctors)
})

doctorRoutes.get('/:id', (c) => {
  const { id } = c.req.param()
  const doctor = db
    .prepare('SELECT * FROM Doctor WHERE DoctorID = ?')
    .get(id)

  if (!doctor) {
    return c.json({ message: 'Doctor not found' }, 404)
  }

  return c.json(doctor)
})

doctorRoutes.post(
  '/',
  zValidator('json', createDoctorSchema),
  async (c) => {
    const body = await c.req.json()

    const result = db.prepare(`
      INSERT INTO Doctor (Name, Specialty, Phone, Email, HireDate)
      VALUES (@Name, @Specialty, @Phone, @Email, @HireDate)
    `).run(body)

    return c.json(
      { message: 'Doctor created', DoctorID: result.lastInsertRowid },
      201
    )
  }
)

doctorRoutes.put('/:id', async (c) => {
  try {
    const { id } = c.req.param()
    const body = await c.req.json()

    const result = db.prepare(`
      UPDATE Doctor SET
        Name = COALESCE(@Name, Name),
        Specialty = COALESCE(@Specialty, Specialty),
        Phone = COALESCE(@Phone, Phone),
        Email = COALESCE(@Email, Email),
        HireDate = COALESCE(@HireDate, HireDate)
      WHERE DoctorID = @id
    `).run({
      Name: body.Name ?? null,
      Specialty: body.Specialty ?? null,
      Phone: body.Phone ?? null,
      Email: body.Email ?? null,
      HireDate: body.HireDate ?? null,
      id
    })

    if (result.changes === 0) {
      return c.json({ message: 'Doctor not found' }, 404)
    }

    return c.json({ message: 'Doctor updated' })
  } catch (err) {
    console.error(err)
    return c.json({ message: 'Internal Server Error' }, 500)
  }
})


doctorRoutes.delete('/:id', (c) => {
  const { id } = c.req.param()
  const result = db
    .prepare('DELETE FROM Doctor WHERE DoctorID = ?')
    .run(id)

  if (result.changes === 0) {
    return c.json({ message: 'Doctor not found' }, 404)
  }

  return c.json({ message: 'Doctor deleted' })
})

export default doctorRoutes

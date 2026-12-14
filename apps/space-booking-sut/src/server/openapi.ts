export function buildOpenApiSpec(serverUrl = '/'): Record<string, unknown> {
  const sandboxHeaderParam = {
    name: 'X-Sandbox-Id',
    in: 'header',
    required: false,
    description: 'Identifier isolasi sandbox (default: "default"). Digunakan untuk parallel testing.',
    schema: { type: 'string', default: 'default', example: 'worker-1' },
  };

  const errorSchema = {
    type: 'object',
    required: ['message'],
    properties: {
      message: { type: 'string' },
      errors: {
        type: 'object',
        additionalProperties: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    },
  };

  const userSchema = {
    type: 'object',
    required: ['id', 'name', 'email', 'role', 'walletBalance'],
    properties: {
      id: { type: 'string', example: 'user-member-1' },
      name: { type: 'string', example: 'Budi Santoso' },
      email: { type: 'string', format: 'email', example: 'member1@twe.test' },
      role: { type: 'string', enum: ['MEMBER', 'APPROVER'] },
      walletBalance: { type: 'integer', example: 1000000 },
    },
  };

  const spaceSchema = {
    type: 'object',
    required: [
      'id',
      'name',
      'city',
      'address',
      'capacity',
      'hourlyRate',
      'facilities',
      'description',
      'category',
      'floor',
      'rating',
      'reviewCount',
      'operatingHours',
      'imageUrl',
      'cancellationPolicy',
    ],
    properties: {
      id: { type: 'string', example: 'space-jkt-merdeka' },
      name: { type: 'string', example: 'Ruang Merdeka' },
      city: { type: 'string', example: 'Jakarta' },
      address: { type: 'string' },
      capacity: { type: 'integer', example: 6 },
      hourlyRate: { type: 'integer', example: 150000 },
      facilities: { type: 'array', items: { type: 'string' } },
      description: { type: 'string' },
      category: { type: 'string', example: 'Meeting Room' },
      floor: { type: 'string', example: 'Lantai 12' },
      rating: { type: 'number', example: 4.8 },
      reviewCount: { type: 'integer', example: 32 },
      operatingHours: { type: 'string', example: '08:00–21:00 WIB' },
      imageUrl: { type: 'string', example: '/images/spaces/space-jkt-merdeka.webp' },
      cancellationPolicy: {
        type: 'string',
        example: 'Gratis batal sebelum jadwal dimulai; saldo & kuota voucher kembali otomatis.',
      },
      bookedSlots: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            startTime: { type: 'string', example: '09:00' },
            endTime: { type: 'string', example: '11:00' },
            status: { type: 'string', enum: ['PENDING_APPROVAL', 'CONFIRMED'] },
          },
        },
      },
    },
  };

  const bookingSchema = {
    type: 'object',
    required: [
      'id',
      'bookingCode',
      'spaceId',
      'spaceName',
      'spaceCity',
      'userId',
      'userName',
      'userEmail',
      'date',
      'startTime',
      'endTime',
      'attendees',
      'purpose',
      'subtotal',
      'discount',
      'totalAmount',
      'voucherCode',
      'status',
      'rejectionReason',
      'approvedBy',
      'createdAt',
      'updatedAt',
    ],
    properties: {
      id: { type: 'string' },
      bookingCode: { type: 'string', example: 'BK-A1B2C3' },
      spaceId: { type: 'string', example: 'space-jkt-merdeka' },
      spaceName: { type: 'string', example: 'Ruang Merdeka' },
      spaceCity: { type: 'string', example: 'Jakarta' },
      userId: { type: 'string' },
      userName: { type: 'string' },
      userEmail: { type: 'string' },
      date: { type: 'string', example: '2027-06-15' },
      startTime: { type: 'string', example: '09:00' },
      endTime: { type: 'string', example: '11:00' },
      attendees: { type: 'integer', example: 4 },
      purpose: { type: 'string', nullable: true, example: 'Sprint Planning Q3' },
      subtotal: { type: 'integer', example: 300000 },
      discount: { type: 'integer', example: 60000 },
      totalAmount: { type: 'integer', example: 240000 },
      voucherCode: { type: 'string', nullable: true, example: 'HEMAT20' },
      status: {
        type: 'string',
        enum: ['PENDING_APPROVAL', 'CONFIRMED', 'REJECTED', 'CANCELLED'],
      },
      rejectionReason: { type: 'string', nullable: true },
      approvedBy: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  };

  const notificationSchema = {
    type: 'object',
    required: ['id', 'userId', 'bookingId', 'type', 'title', 'message', 'isRead', 'createdAt'],
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      bookingId: { type: 'string', nullable: true },
      type: {
        type: 'string',
        enum: [
          'BOOKING_CONFIRMED',
          'BOOKING_PENDING_APPROVAL',
          'BOOKING_APPROVED',
          'BOOKING_REJECTED',
          'BOOKING_CANCELLED',
        ],
      },
      title: { type: 'string' },
      message: { type: 'string' },
      isRead: { type: 'boolean' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  };

  const walletTransactionSchema = {
    type: 'object',
    required: ['id', 'userId', 'bookingId', 'type', 'amount', 'balanceAfter', 'description', 'createdAt'],
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      bookingId: { type: 'string', nullable: true },
      type: {
        type: 'string',
        enum: [
          'INITIAL_CREDIT',
          'BOOKING_DEBIT',
          'BOOKING_REFUND_CANCEL',
          'BOOKING_REFUND_REJECT',
        ],
      },
      amount: { type: 'integer', example: -240000 },
      balanceAfter: { type: 'integer', example: 760000 },
      description: { type: 'string', example: 'Booking BK-A1B2C3 — Ruang Merdeka' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  };

  const voucherPreviewResponseSchema = {
    type: 'object',
    required: ['valid', 'voucher', 'hours', 'subtotal', 'discount', 'totalAmount', 'requiresApproval'],
    properties: {
      valid: { type: 'boolean', example: true },
      voucher: {
        type: 'object',
        required: ['code', 'type', 'value', 'minSpend', 'remainingQuota'],
        properties: {
          code: { type: 'string', example: 'HEMAT20' },
          type: { type: 'string', enum: ['PERCENT', 'FIXED'] },
          value: { type: 'integer', example: 20 },
          minSpend: { type: 'integer', example: 200000 },
          remainingQuota: { type: 'integer', example: 5 },
        },
      },
      hours: { type: 'number', example: 2 },
      subtotal: { type: 'integer', example: 300000 },
      discount: { type: 'integer', example: 60000 },
      totalAmount: { type: 'integer', example: 240000 },
      requiresApproval: { type: 'boolean', example: false },
    },
  };

  const errRef = { $ref: '#/components/schemas/ErrorResponse' };

  return {
    openapi: '3.0.3',
    info: {
      title: 'TWE Labs — Space Booking SUT API',
      version: '2.0.0',
      description:
        'Target latihan API & Web Hybrid Automation untuk kelas Ngulik Playwright (v2.0.0) dan Ngulik Maestro. Mendukung isolasi per X-Sandbox-Id dan reset deterministik lewat POST /testing/reset.',
    },
    servers: [{ url: serverUrl }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ErrorResponse: errorSchema,
        User: userSchema,
        Space: spaceSchema,
        Booking: bookingSchema,
        Notification: notificationSchema,
        WalletTransaction: walletTransactionSchema,
        VoucherPreviewResponse: voucherPreviewResponseSchema,
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['System'],
          summary: 'Health check',
          parameters: [sandboxHeaderParam],
          responses: {
            '200': {
              description: 'Service healthy',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { status: { type: 'string', example: 'ok' } },
                  },
                },
              },
            },
            '422': { description: 'X-Sandbox-Id invalid', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/testing/reset': {
        post: {
          tags: ['System'],
          summary: 'Reset & seed ulang sandbox pemanggil (<100ms)',
          parameters: [sandboxHeaderParam],
          responses: {
            '200': {
              description: 'Sandbox berhasil direset',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      sandboxId: { type: 'string' },
                      reset: { type: 'boolean', example: true },
                    },
                  },
                },
              },
            },
            '422': { description: 'X-Sandbox-Id invalid', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registrasi akun MEMBER baru (saldo awal Rp 1.000.000)',
          parameters: [sandboxHeaderParam],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'email', 'password'],
                  properties: {
                    name: { type: 'string', example: 'Rina Putri' },
                    email: { type: 'string', format: 'email', example: 'rina@twe.test' },
                    password: { type: 'string', minLength: 8, example: 'Password123!' },
                  },
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Akun berhasil dibuat',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            '409': { description: 'Email sudah terdaftar', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Validasi payload gagal', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login akun MEMBER atau APPROVER untuk memperoleh JWT',
          parameters: [sandboxHeaderParam],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email', example: 'member1@twe.test' },
                    password: { type: 'string', example: 'Password123!' },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Login berhasil',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            '401': { description: 'Kredensial salah', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Validasi payload gagal', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Profil user yang sedang login beserta saldo wallet terkini',
          security: [{ bearerAuth: [] }],
          parameters: [sandboxHeaderParam],
          responses: {
            '200': {
              description: 'Profil user',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { user: { $ref: '#/components/schemas/User' } },
                  },
                },
              },
            },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/spaces': {
        get: {
          tags: ['Spaces'],
          summary: 'Daftar katalog ruang dengan filter, sorting, dan paginasi opsional',
          parameters: [
            sandboxHeaderParam,
            { name: 'city', in: 'query', schema: { type: 'string', example: 'Jakarta' } },
            { name: 'category', in: 'query', schema: { type: 'string', example: 'Meeting Room' } },
            { name: 'minCapacity', in: 'query', schema: { type: 'integer', minimum: 1, example: 6 } },
            { name: 'date', in: 'query', schema: { type: 'string', example: '2027-06-15' } },
            { name: 'q', in: 'query', schema: { type: 'string', example: 'Merdeka' } },
            {
              name: 'facility',
              in: 'query',
              description: 'Filter fasilitas (bisa dipisah koma atau diulang; semua fasilitas harus dimiliki ruang)',
              schema: { type: 'string', example: 'Whiteboard,Smart TV' },
            },
            {
              name: 'sort',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['featured', 'price_asc', 'price_desc', 'capacity_desc', 'rating_desc'],
                default: 'featured',
              },
            },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, example: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, example: 6 } },
          ],
          responses: {
            '200': {
              description: 'Daftar ruang',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['items', 'total', 'page', 'limit', 'totalPages'],
                    properties: {
                      items: { type: 'array', items: { $ref: '#/components/schemas/Space' } },
                      total: { type: 'integer', example: 12 },
                      page: { type: 'integer', example: 1 },
                      limit: { type: 'integer', example: 6 },
                      totalPages: { type: 'integer', example: 2 },
                    },
                  },
                },
              },
            },
            '422': { description: 'Query parameter tidak valid', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/spaces/{id}': {
        get: {
          tags: ['Spaces'],
          summary: 'Detail ruang berdasarkan ID (opsional ?date=YYYY-MM-DD untuk bookedSlots)',
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'space-jkt-merdeka' } },
            { name: 'date', in: 'query', required: false, schema: { type: 'string', example: '2028-06-15' } },
          ],
          responses: {
            '200': { description: 'Detail ruang', content: { 'application/json': { schema: { $ref: '#/components/schemas/Space' } } } },
            '404': { description: 'Ruang tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Parameter date tidak valid', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/vouchers/preview': {
        post: {
          tags: ['Vouchers'],
          summary: 'Validasi kode voucher dan hitung simulasi diskon tanpa mengubah kuota/saldo',
          security: [{ bearerAuth: [] }],
          parameters: [sandboxHeaderParam],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['spaceId', 'startTime', 'endTime', 'voucherCode'],
                  properties: {
                    spaceId: { type: 'string', example: 'space-jkt-merdeka' },
                    startTime: { type: 'string', example: '09:00' },
                    endTime: { type: 'string', example: '11:00' },
                    voucherCode: { type: 'string', example: 'HEMAT20' },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Pratinjau voucher valid',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/VoucherPreviewResponse' } } },
            },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Ruang tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Validasi payload atau voucher gagal', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/bookings': {
        post: {
          tags: ['Bookings'],
          summary: 'Buat booking baru (khusus MEMBER)',
          security: [{ bearerAuth: [] }],
          parameters: [sandboxHeaderParam],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['spaceId', 'date', 'startTime', 'endTime', 'attendees'],
                  properties: {
                    spaceId: { type: 'string', example: 'space-jkt-merdeka' },
                    date: { type: 'string', example: '2027-06-15' },
                    startTime: { type: 'string', example: '09:00' },
                    endTime: { type: 'string', example: '11:00' },
                    attendees: { type: 'integer', minimum: 1, example: 4 },
                    purpose: { type: 'string', maxLength: 200, example: 'Sprint Review Tim Produk' },
                    voucherCode: { type: 'string', example: 'HEMAT20' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Booking dibuat', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'APPROVER tidak boleh membuat booking', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Ruang tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '409': { description: 'Double-booking pada slot bersinggungan', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Validasi payload, voucher, atau saldo gagal', content: { 'application/json': { schema: errRef } } },
          },
        },
        get: {
          tags: ['Bookings'],
          summary: 'Daftar booking (MEMBER: milik sendiri; APPROVER: semua antrean)',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            {
              name: 'status',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['PENDING_APPROVAL', 'CONFIRMED', 'REJECTED', 'CANCELLED'],
              },
            },
            {
              name: 'q',
              in: 'query',
              description: 'Cari berdasarkan bookingCode, nama/kota ruang, nama/email pemesan, atau keperluan',
              schema: { type: 'string', example: 'Sudirman' },
            },
          ],
          responses: {
            '200': {
              description: 'Daftar booking',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      items: { type: 'array', items: { $ref: '#/components/schemas/Booking' } },
                    },
                  },
                },
              },
            },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Status filter invalid', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Detail booking (Owner MEMBER atau APPROVER; MEMBER lain -> 403 IDOR)',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Detail booking', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'IDOR: bukan milik MEMBER pemanggil', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Booking tidak ditemukan', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/bookings/{id}/cancel': {
        post: {
          tags: ['Bookings'],
          summary: 'Batalkan booking aktif milik sendiri + rollback saldo/voucher/slot',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Booking dibatalkan', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'Hanya owner MEMBER yang boleh membatalkan', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Booking tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '409': { description: 'Transisi status tidak valid', content: { 'application/json': { schema: errRef } } },
          },
        },
        patch: {
          tags: ['Bookings'],
          summary: 'Alias PATCH untuk membatalkan booking aktif milik sendiri',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Booking dibatalkan', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'Hanya owner MEMBER yang boleh membatalkan', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Booking tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '409': { description: 'Transisi status tidak valid', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/bookings/{id}/approve': {
        post: {
          tags: ['Approvals'],
          summary: 'Setujui booking PENDING_APPROVAL (khusus APPROVER)',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Booking disetujui (CONFIRMED)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'Khusus APPROVER', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Booking tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '409': { description: 'Status bukan PENDING_APPROVAL', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/bookings/{id}/reject': {
        post: {
          tags: ['Approvals'],
          summary: 'Tolak booking PENDING_APPROVAL dengan alasan wajib + rollback atomik (khusus APPROVER)',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['reason'],
                  properties: {
                    reason: { type: 'string', example: 'Anggaran divisi bulan ini sudah penuh.' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Booking ditolak (REJECTED) & rollback selesai', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'Khusus APPROVER', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Booking tidak ditemukan', content: { 'application/json': { schema: errRef } } },
            '409': { description: 'Status bukan PENDING_APPROVAL', content: { 'application/json': { schema: errRef } } },
            '422': { description: 'Alasan penolakan kosong/whitespace', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/wallet/transactions': {
        get: {
          tags: ['Wallet'],
          summary: 'Riwayat mutasi saldo wallet milik user yang login (terbaru lebih dulu)',
          security: [{ bearerAuth: [] }],
          parameters: [sandboxHeaderParam],
          responses: {
            '200': {
              description: 'Saldo terkini dan riwayat mutasi wallet',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['balance', 'items'],
                    properties: {
                      balance: { type: 'integer', example: 760000 },
                      items: { type: 'array', items: { $ref: '#/components/schemas/WalletTransaction' } },
                    },
                  },
                },
              },
            },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'Daftar notifikasi in-app milik user yang login beserta unreadCount',
          security: [{ bearerAuth: [] }],
          parameters: [sandboxHeaderParam],
          responses: {
            '200': {
              description: 'Daftar notifikasi',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      items: { type: 'array', items: { $ref: '#/components/schemas/Notification' } },
                      unreadCount: { type: 'integer' },
                    },
                  },
                },
              },
            },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
      '/notifications/{id}/read': {
        patch: {
          tags: ['Notifications'],
          summary: 'Tandai notifikasi milik sendiri sebagai sudah dibaca',
          security: [{ bearerAuth: [] }],
          parameters: [
            sandboxHeaderParam,
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Notifikasi ditandai terbaca', content: { 'application/json': { schema: { $ref: '#/components/schemas/Notification' } } } },
            '401': { description: 'Unauthenticated', content: { 'application/json': { schema: errRef } } },
            '403': { description: 'Notifikasi milik user lain', content: { 'application/json': { schema: errRef } } },
            '404': { description: 'Notifikasi tidak ditemukan', content: { 'application/json': { schema: errRef } } },
          },
        },
      },
    },
  };
}

export function renderSwaggerHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TWE Labs — Space Booking SUT API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css" />
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #fafafa; }
    .twe-topbar {
      background: #0f172a;
      color: #f8fafc;
      padding: 12px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 14px;
    }
    .twe-topbar a { color: #38bdf8; text-decoration: none; margin-left: 16px; }
    .twe-topbar a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="twe-topbar">
    <div><strong>TWE Labs — Space Booking SUT</strong> · API Reference (v2.0.0)</div>
    <div>
      <a href="/spaces">Buka Web UI</a>
      <a href="/openapi.json">OpenAPI JSON</a>
      <a href="/health">Health</a>
    </div>
  </div>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
  <script>
    window.addEventListener('DOMContentLoaded', () => {
      if (window.SwaggerUIBundle) {
        window.SwaggerUIBundle({
          url: '/openapi.json',
          dom_id: '#swagger-ui',
          persistAuthorization: true,
          docExpansion: 'list',
          defaultModelsExpandDepth: 1,
        });
      }
    });
  </script>
</body>
</html>`;
}

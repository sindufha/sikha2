import * as XLSX from 'xlsx-js-style'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { STATUS_LABELS, type StatusPresensi } from '@/types'

type LaporanRecord = {
  id: string
  tanggal: string | Date
  status: StatusPresensi
  jamDatang?: string | Date | null
  keterangan?: string | null
  siswa?: {
    nis?: string
    nama?: string
    kelas?: {
      nama?: string
    } | null
  } | null
}

type ExportFilters = {
  kelasLabel?: string
  tanggalMulai?: string
  tanggalSelesai?: string
  statusLabel?: string
  generatedBy?: string
}

const STATUS_ORDER: StatusPresensi[] = ['HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'ALFA']

const PRIMARY_BLUE = '007AFF'
const BLUE_DARK = '1E3A8A' // Deep Navy Blue for headers
const BLUE_MID = '4B5563' // Muted Gray for subtitles
const BLUE_LIGHT = 'AEC7ED' // Border accents
const BORDER_COLOR = 'E7E7EE'
const ROW_ALT_COLOR = 'F9F9FA'
const WHITE = 'FFFFFF'

const STATUS_COLORS: Record<StatusPresensi, { bg: string; text: string }> = {
  HADIR: { bg: 'EBF9EE', text: '1C7430' },
  TERLAMBAT: { bg: 'FFF5E6', text: 'B36B00' },
  IZIN: { bg: 'EDEDFF', text: '3B3A9E' },
  SAKIT: { bg: 'FFFDF0', text: '8A6D3B' },
  ALFA: { bg: 'FFEBEA', text: 'B31B12' },
}

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
  })
}

function formatDateShort(date: string | Date) {
  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function formatTime(date?: string | Date | null) {
  if (!date) return '-'
  return new Date(date).toLocaleTimeString('id-ID', {
    hour: '2-digit', minute: '2-digit',
  })
}

function toMonthKey(value: string) {
  const [year, month] = value.split('-')
  return `${year}-${month}`
}

function isSingleMonthRange(start?: string, end?: string) {
  if (!start || !end) return false
  return toMonthKey(start) === toMonthKey(end)
}

const HEADER_STYLE: Partial<XLSX.CellStyle> = {
  font: { bold: true, color: { rgb: WHITE }, sz: 11, name: 'Calibri' },
  fill: { fgColor: { rgb: BLUE_DARK } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: {
    top: { style: 'thin', color: { rgb: BLUE_LIGHT } },
    bottom: { style: 'thin', color: { rgb: BLUE_LIGHT } },
    left: { style: 'thin', color: { rgb: BLUE_LIGHT } },
    right: { style: 'thin', color: { rgb: BLUE_LIGHT } },
  },
}

const TITLE_STYLE: Partial<XLSX.CellStyle> = {
  font: { bold: true, color: { rgb: BLUE_DARK }, sz: 14, name: 'Calibri' },
  alignment: { horizontal: 'left', vertical: 'center' },
}

const SUBTITLE_STYLE: Partial<XLSX.CellStyle> = {
  font: { color: { rgb: BLUE_MID }, sz: 10, name: 'Calibri' },
  alignment: { horizontal: 'left', vertical: 'center' },
}

const LABEL_STYLE: Partial<XLSX.CellStyle> = {
  font: { bold: true, color: { rgb: BLUE_DARK }, sz: 10, name: 'Calibri' },
  alignment: { horizontal: 'left', vertical: 'center' },
  border: {
    top: { style: 'thin', color: { rgb: BORDER_COLOR } },
    bottom: { style: 'thin', color: { rgb: BORDER_COLOR } },
    left: { style: 'thin', color: { rgb: BORDER_COLOR } },
    right: { style: 'thin', color: { rgb: BORDER_COLOR } },
  },
}

const INFO_LABEL_STYLE: Partial<XLSX.CellStyle> = {
  ...LABEL_STYLE,
  fill: { fgColor: { rgb: ROW_ALT_COLOR } },
}

const VALUE_STYLE: Partial<XLSX.CellStyle> = {
  font: { sz: 10, name: 'Calibri' },
  alignment: { horizontal: 'left', vertical: 'center' },
  border: {
    top: { style: 'thin', color: { rgb: BORDER_COLOR } },
    bottom: { style: 'thin', color: { rgb: BORDER_COLOR } },
    left: { style: 'thin', color: { rgb: BORDER_COLOR } },
    right: { style: 'thin', color: { rgb: BORDER_COLOR } },
  },
}

const CELL_STYLE: Partial<XLSX.CellStyle> = {
  font: { sz: 10, name: 'Calibri' },
  alignment: { horizontal: 'center', vertical: 'center' },
  border: {
    top: { style: 'thin', color: { rgb: BORDER_COLOR } },
    bottom: { style: 'thin', color: { rgb: BORDER_COLOR } },
    left: { style: 'thin', color: { rgb: BORDER_COLOR } },
    right: { style: 'thin', color: { rgb: BORDER_COLOR } },
  },
}

const ALT_ROW_STYLE: Partial<XLSX.CellStyle> = {
  ...CELL_STYLE,
  fill: { fgColor: { rgb: ROW_ALT_COLOR } },
}

function sv(v: any, style?: Partial<XLSX.CellStyle>): XLSX.CellObject {
  return { t: typeof v === 'number' ? 'n' : 's', v, s: style || CELL_STYLE }
}

function mergeStyles(base: Partial<XLSX.CellStyle>, overrides: Partial<XLSX.CellStyle>): Partial<XLSX.CellStyle> {
  const result: Partial<XLSX.CellStyle> = {
    ...base,
    font: base.font || overrides.font ? { ...base.font, ...overrides.font } : undefined,
    alignment: base.alignment || overrides.alignment ? { ...base.alignment, ...overrides.alignment } : undefined,
    border: base.border || overrides.border ? { ...base.border, ...overrides.border } : undefined,
  }

  if (base.fill || overrides.fill) {
    result.fill = { ...base.fill, ...overrides.fill }
  }

  return result
}

function buildInfoBlock(filters: ExportFilters) {
  return [
    [sv('LAPORAN ABSENSI SISWA', TITLE_STYLE)],
    [sv(`${filters.kelasLabel || 'Semua Kelas'} | ${filters.statusLabel || 'Semua Status'}`, SUBTITLE_STYLE)],
    [sv('')],
    [sv('Kelas', INFO_LABEL_STYLE), sv(filters.kelasLabel || 'Semua Kelas', VALUE_STYLE)],
    [sv('Periode', INFO_LABEL_STYLE), sv(`${filters.tanggalMulai || '-'} s/d ${filters.tanggalSelesai || '-'}`, VALUE_STYLE)],
    [sv('Status', INFO_LABEL_STYLE), sv(filters.statusLabel || 'Semua Status', VALUE_STYLE)],
    [sv('Dicetak Oleh', INFO_LABEL_STYLE), sv(filters.generatedBy || '-', VALUE_STYLE)],
    [sv('Waktu Cetak', INFO_LABEL_STYLE), sv(new Date().toLocaleString('id-ID'), VALUE_STYLE)],
    [sv('')],
  ]
}

function buildSummaryRows(data: LaporanRecord[]) {
  const counts = STATUS_ORDER.reduce<Record<StatusPresensi, number>>((acc, status) => {
    acc[status] = data.filter((item) => item.status === status).length
    return acc
  }, {} as Record<StatusPresensi, number>)

  const headerRow = [sv('Ringkasan', HEADER_STYLE), sv('Jumlah', HEADER_STYLE)]
  const dataRows = [
    [sv('Total Data', mergeStyles(CELL_STYLE, { font: { bold: true } })), sv(data.length, mergeStyles(CELL_STYLE, { font: { bold: true } }))],
    ...STATUS_ORDER.map((status, i) => {
      const isAlt = i % 2 === 0
      const baseStyle = isAlt ? ALT_ROW_STYLE : CELL_STYLE
      const colorInfo = STATUS_COLORS[status]
      const labelStyle = mergeStyles(baseStyle, { font: { bold: true, color: { rgb: colorInfo.text } } })
      const valStyle = mergeStyles(baseStyle, { fill: { fgColor: { rgb: colorInfo.bg } }, font: { bold: true, color: { rgb: colorInfo.text } } })
      return [
        sv(STATUS_LABELS[status], labelStyle),
        sv(counts[status], valStyle),
      ]
    }),
  ]

  return { rows: [headerRow, ...dataRows], cols: [{ wch: 20 }, { wch: 14 }] }
}

function buildDetailRows(data: LaporanRecord[]) {
  const headers = ['No', 'Tanggal', 'NIS', 'Nama', 'Kelas', 'Status', 'Jam Datang', 'Keterangan']
  const headerRow = headers.map((h) => sv(h, HEADER_STYLE))

  const dataRows = data.map((item, index) => {
    const isAlt = index % 2 === 1
    const baseStyle = isAlt ? ALT_ROW_STYLE : CELL_STYLE
    const colorInfo = STATUS_COLORS[item.status]
    const statusStyle = mergeStyles(baseStyle, {
      font: { bold: true, color: { rgb: colorInfo.text } },
      fill: { fgColor: { rgb: colorInfo.bg } }
    })

    return [
      sv(index + 1, baseStyle),
      sv(formatDateShort(item.tanggal), baseStyle),
      sv(item.siswa?.nis || '-', baseStyle),
      sv(item.siswa?.nama || '-', mergeStyles(baseStyle, { alignment: { horizontal: 'left' } })),
      sv(item.siswa?.kelas?.nama || '-', baseStyle),
      sv(STATUS_LABELS[item.status], statusStyle),
      sv(formatTime(item.jamDatang), baseStyle),
      sv(item.keterangan || '-', mergeStyles(baseStyle, { alignment: { horizontal: 'left' } })),
    ]
  })

  return { rows: [headerRow, ...dataRows], cols: [{ wch: 6 }, { wch: 14 }, { wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 24 }] }
}

function buildRecapRows(data: LaporanRecord[]) {
  const grouped = new Map<string, {
    nis: string; nama: string; kelas: string
    counts: Record<StatusPresensi, number>
    latestDate?: string | Date
  }>()

  data.forEach((item) => {
    const nis = item.siswa?.nis || '-'
    const nama = item.siswa?.nama || '-'
    const kelas = item.siswa?.kelas?.nama || '-'
    const key = `${nis}-${nama}-${kelas}`

    if (!grouped.has(key)) {
      grouped.set(key, {
        nis, nama, kelas,
        counts: { HADIR: 0, TERLAMBAT: 0, IZIN: 0, SAKIT: 0, ALFA: 0 },
      })
    }

    const student = grouped.get(key)!
    student.counts[item.status] += 1
    if (!student.latestDate || new Date(item.tanggal) > new Date(student.latestDate)) {
      student.latestDate = item.tanggal
    }
  })

  const headers = ['No', 'NIS', 'Nama', 'Kelas', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alfa', 'Total', 'Terakhir']
  const headerRow = headers.map((h) => sv(h, HEADER_STYLE))

  const students = Array.from(grouped.values())
    .sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama))

  const dataRows = students.map((student, index) => {
    const isAlt = index % 2 === 1
    const baseStyle = isAlt ? ALT_ROW_STYLE : CELL_STYLE

    return [
      sv(index + 1, baseStyle),
      sv(student.nis, baseStyle),
      sv(student.nama, mergeStyles(baseStyle, { alignment: { horizontal: 'left' } })),
      sv(student.kelas, baseStyle),
      sv(student.counts.HADIR, mergeStyles(baseStyle, { font: { bold: true, color: { rgb: STATUS_COLORS.HADIR.text } } })),
      sv(student.counts.TERLAMBAT, mergeStyles(baseStyle, { font: { bold: true, color: { rgb: STATUS_COLORS.TERLAMBAT.text } } })),
      sv(student.counts.IZIN, mergeStyles(baseStyle, { font: { bold: true, color: { rgb: STATUS_COLORS.IZIN.text } } })),
      sv(student.counts.SAKIT, mergeStyles(baseStyle, { font: { bold: true, color: { rgb: STATUS_COLORS.SAKIT.text } } })),
      sv(student.counts.ALFA, mergeStyles(baseStyle, { font: { bold: true, color: { rgb: STATUS_COLORS.ALFA.text } } })),
      sv(Object.values(student.counts).reduce((s, v) => s + v, 0), mergeStyles(baseStyle, { font: { bold: true, color: { rgb: PRIMARY_BLUE } } })),
      sv(student.latestDate ? formatDateShort(student.latestDate) : '-', baseStyle),
    ]
  })

  return { rows: [headerRow, ...dataRows], cols: [{ wch: 6 }, { wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 8 }, { wch: 12 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 14 }] }
}

function buildMatrixRows(data: LaporanRecord[]) {
  const sortedDates = Array.from(new Set(data.map((item) => new Date(item.tanggal).toISOString().slice(0, 10))))
    .sort()

  const grouped = new Map<string, Record<string, string | number>>()

  data.forEach((item) => {
    const nis = item.siswa?.nis || '-'
    const nama = item.siswa?.nama || '-'
    const kelas = item.siswa?.kelas?.nama || '-'
    const key = `${nis}-${nama}-${kelas}`

    if (!grouped.has(key)) {
      grouped.set(key, { NIS: nis, Nama: nama, Kelas: kelas })
    }

    const row = grouped.get(key)!
    row[new Date(item.tanggal).toISOString().slice(0, 10)] = STATUS_LABELS[item.status]
  })

  const dayHeaders = sortedDates.map((d) => String(Number(d.slice(-2))).padStart(2, '0'))
  const headers = ['No', 'NIS', 'Nama', 'Kelas', ...dayHeaders]
  const headerRow = headers.map((h) => sv(h, HEADER_STYLE))

  const entries = Array.from(grouped.values())
    .sort((a, b) => String(a.Kelas).localeCompare(String(b.Kelas)) || String(a.Nama).localeCompare(String(b.Nama)))

  const dataRows = entries.map((row, index) => {
    const isAlt = index % 2 === 1
    const baseStyle = isAlt ? ALT_ROW_STYLE : CELL_STYLE

    const cells = [
      sv(index + 1, baseStyle),
      sv(row.NIS, baseStyle),
      sv(row.Nama, mergeStyles(baseStyle, { alignment: { horizontal: 'left' } })),
      sv(row.Kelas, baseStyle),
    ]

    sortedDates.forEach((dateKey) => {
      const statusLabel = row[dateKey] as string | undefined
      const statusKey = Object.keys(STATUS_LABELS).find(key => STATUS_LABELS[key as StatusPresensi] === statusLabel) as StatusPresensi | undefined

      if (statusKey) {
        const statusInfo = STATUS_COLORS[statusKey]
        const cellStyle = mergeStyles(baseStyle, {
          font: { bold: true, color: { rgb: statusInfo.text } },
          fill: { fgColor: { rgb: statusInfo.bg } }
        })
        cells.push(sv(statusLabel, cellStyle))
      } else {
        cells.push(sv('-', baseStyle))
      }
    })

    return cells
  })

  const cols = [{ wch: 6 }, { wch: 12 }, { wch: 24 }, { wch: 12 }, ...sortedDates.map(() => ({ wch: 10 }))]
  return { rows: [headerRow, ...dataRows], cols }
}

function createStyledSheet(rows: XLSX.CellObject[][], cols: XLSX.ColInfo[]): XLSX.WorkSheet {
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  sheet['!cols'] = cols
  return sheet
}

export function exportLaporanToExcel(data: LaporanRecord[], filters: ExportFilters) {
  const workbook = XLSX.utils.book_new()

  const infoBlock = buildInfoBlock(filters)
  const summary = buildSummaryRows(data)
  const summarySheet = createStyledSheet([...infoBlock, ...summary.rows], summary.cols)
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan')

  const detail = buildDetailRows(data)
  const detailSheet = createStyledSheet(detail.rows, detail.cols)
  XLSX.utils.book_append_sheet(workbook, detailSheet, 'List Harian')

  const recap = buildRecapRows(data)
  const recapSheet = createStyledSheet(recap.rows, recap.cols)
  XLSX.utils.book_append_sheet(workbook, recapSheet, 'Rekap Siswa')

  if (isSingleMonthRange(filters.tanggalMulai, filters.tanggalSelesai)) {
    const matrix = buildMatrixRows(data)
    if (matrix.rows.length > 1) {
      const matrixSheet = createStyledSheet(matrix.rows, matrix.cols)
      XLSX.utils.book_append_sheet(workbook, matrixSheet, 'Matriks Bulanan')
    }
  }

  const start = filters.tanggalMulai || 'semua'
  const end = filters.tanggalSelesai || 'semua'
  XLSX.writeFile(workbook, `Laporan_Absensi_${start}_${end}.xlsx`)
}

export function exportLaporanToPdf(data: LaporanRecord[], filters: ExportFilters) {
  const doc = new jsPDF('landscape', 'mm', 'a4')

  doc.setFontSize(16)
  doc.setTextColor(8, 81, 156)
  doc.text('LAPORAN ABSENSI SISWA', 14, 18)

  doc.setFontSize(10)
  doc.setTextColor(49, 130, 189)
  doc.text(`${filters.kelasLabel || 'Semua Kelas'} | ${filters.statusLabel || 'Semua Status'}`, 14, 25)

  doc.setFontSize(8)
  doc.setTextColor(100, 100, 100)
  doc.text(`Periode: ${filters.tanggalMulai || '-'} s/d ${filters.tanggalSelesai || '-'}`, 14, 30)
  doc.text(`Dicetak oleh: ${filters.generatedBy || '-'}`, doc.internal.pageSize.width - 14, 30, { align: 'right' })

  const headers = [['No', 'Tanggal', 'NIS', 'Nama', 'Kelas', 'Status', 'Jam Datang', 'Keterangan']]
  const rows = data.map((item, i) => [
    String(i + 1),
    formatDate(item.tanggal),
    item.siswa?.nis || '-',
    item.siswa?.nama || '-',
    item.siswa?.kelas?.nama || '-',
    STATUS_LABELS[item.status],
    formatTime(item.jamDatang),
    item.keterangan || '-',
  ])

  autoTable(doc, {
    head: headers,
    body: rows,
    startY: 34,
    styles: {
      fontSize: 7,
      cellPadding: 2,
      lineColor: [189, 189, 189],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [8, 81, 156],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 28, halign: 'center' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 50 },
      4: { cellWidth: 22, halign: 'center' },
      5: { cellWidth: 20, halign: 'center' },
      6: { cellWidth: 18, halign: 'center' },
      7: { cellWidth: 40 },
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
    margin: { top: 34, bottom: 10 },
    didDrawPage: (data: any) => {
      doc.setFontSize(7)
      doc.setTextColor(150, 150, 150)
      doc.text(
        `Halaman ${data.pageNumber}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 8,
        { align: 'center' },
      )
    },
  })

  const start = filters.tanggalMulai || 'semua'
  const end = filters.tanggalSelesai || 'semua'
  doc.save(`Laporan_Absensi_${start}_${end}.pdf`)
}

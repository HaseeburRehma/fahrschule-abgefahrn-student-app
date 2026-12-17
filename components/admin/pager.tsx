/**
 * Paging for admin lists: `usePaged` slices a list into pages, `Pager` draws
 * the bar (same look as the students list: range, page size, page numbers).
 */
import React, { useEffect, useMemo, useState } from 'react'
import { CaretLeft } from 'phosphor-react-native/src/icons/CaretLeft'
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight'

import { Pagination } from '@/components/admin/kit'
import { PAGE_SIZES, pageWindow, paginate, type PageInfo } from '@/lib/admin-list'
import { useTranslation } from '@/lib/i18n'

/** Page state for a list; jumps back to page 1 when `resetKey` changes (search, filter). */
export function usePaged<T>(list: T[], initialSize = 25, resetKey?: unknown) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<number>(initialSize)
  useEffect(() => setPage(1), [resetKey, pageSize])
  const pg = useMemo(() => paginate(list, page, pageSize), [list, page, pageSize])
  return { pg, setPage, pageSize, setPageSize }
}

export function Pager<T>({
  pg,
  onPage,
  pageSize,
  onPageSize,
}: {
  pg: PageInfo<T>
  onPage: (p: number) => void
  pageSize: number
  onPageSize: (n: number) => void
}) {
  const { t } = useTranslation()
  return (
    <Pagination
      page={pg.page}
      pages={pg.pages}
      from={pg.from}
      to={pg.to}
      total={pg.total}
      onPage={onPage}
      pageSize={pageSize}
      pageSizes={PAGE_SIZES}
      onPageSize={onPageSize}
      window={pageWindow(pg.page, pg.pages)}
      prevIcon={<CaretLeft size={16} color="#E5E5E5" weight="bold" />}
      nextIcon={<CaretRight size={16} color="#E5E5E5" weight="bold" />}
      labels={{
        showing: t('list.showing', { from: pg.from, to: pg.to, total: pg.total }),
        perPage: t('list.perPage'),
        prev: t('list.prev'),
        next: t('list.next'),
        page: (n) => t('list.page', { n }),
        pageOf: t('list.pageOf', { page: pg.page, pages: pg.pages }),
      }}
    />
  )
}

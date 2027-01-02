import { app } from 'electron'
import { writeFile } from 'fs/promises'
import { join } from 'path'

const answer = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

/**
 * In Orivon, FreeTube was a website before it was this app, and kept its data in the page's own database.
 * Each of its files is taken over once: one that is here already is left as it is.
 * @param {string[]} names
 */
export async function takeWebsiteData(names) {
  if (!('orivon' in globalThis) || !(await indexedDB.databases()).some(({ name }) => name === 'NeDB')) { return }

  const database = await answer(indexedDB.open('NeDB'))
  try {
    const store = database.transaction('nedbdata').objectStore('nedbdata')
    const texts = await Promise.all(names.map((name) => answer(store.get(`${name}.db`))))

    for (const [index, name] of names.entries()) {
      if (typeof texts[index] !== 'string') { continue }
      await writeFile(join(app.getPath('userData'), `${name}.db`), texts[index], { flag: 'wx' }).catch((error) => {
        if (error.code !== 'EEXIST') { console.error(`The ${name} of the website could not be taken over`, error) }
      })
    }
  } finally {
    database.close()
  }
}

import Image from 'next/image'
import { GENIE_TITLE } from './chatbot-dictionaries'

export default function GenieTitle() {
  return (
    <h2 className="genie-title" dir="ltr">
      <bdi>{GENIE_TITLE}</bdi>
      <Image className="genie-portrait" src="/genie-portrait.webp" alt="" width={48} height={48} loading="eager" />
    </h2>
  )
}

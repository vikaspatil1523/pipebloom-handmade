import { useState } from 'react'
import { db } from '../supabase.js'

export default function Profile({ admin, setAdmin, say, fail }) {
  const [name, setName] = useState(admin.display_name)
  const [pass, setPass] = useState({ current: '', next: '', again: '' })

  const saveName = async (e) => {
    e.preventDefault()
    const { data, error } = await db.from('admin_users').update({ display_name: name.trim() }).eq('user_id', admin.user_id).select()
    if (error || !data?.length) return fail(error?.message || 'Could not save.')
    setAdmin(data[0]); say('Profile saved.')
  }
  const changePassword = async (e) => {
    e.preventDefault()
    if (pass.next.length < 10) return fail('Use at least 10 characters.')
    if (pass.next !== pass.again) return fail('The two new passwords do not match.')
    const check = await db.auth.signInWithPassword({ email: admin.email, password: pass.current })
    if (check.error) return fail('Your current password is not correct.')
    const { error } = await db.auth.updateUser({ password: pass.next })
    if (error) return fail(error.message)
    setPass({ current: '', next: '', again: '' }); say('Password changed.')
  }
  const field = (key, label, auto) => (
    <label>{label}<input type="password" autoComplete={auto} required value={pass[key]} onChange={(e) => setPass({ ...pass, [key]: e.target.value })} /></label>
  )

  return (
    <>
      <div className="a-head"><h1>Admin Profile</h1></div>
      <form className="a-box a-form" onSubmit={saveName}>
        <label>Email<input value={admin.email} readOnly /></label>
        <label>Your name<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn">Save profile</button>
      </form>
      <form className="a-box a-form" onSubmit={changePassword}>
        <h2>Change password</h2>
        {field('current', 'Current password', 'current-password')}
        {field('next', 'New password', 'new-password')}
        {field('again', 'Repeat new password', 'new-password')}
        <button className="btn">Change password</button>
      </form>
    </>
  )
}

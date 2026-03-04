async function seedPatients() {
  const patients = [
    {
      name: "John Doe",
      phone: "1234567890",
      vitals: { bp: "120/80", hr: "72", temp: "98.6" }
    },
    {
      name: "Jane Smith",
      phone: "0987654321",
      vitals: { bp: "118/76", hr: "68", temp: "98.2" }
    },
    {
      name: "Alice Johnson",
      phone: "5551234567",
      vitals: { bp: "125/82", hr: "78", temp: "99.1" }
    }
  ];

  for (const p of patients) {
    try {
      const res = await fetch('http://localhost:4000/api/patients/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p)
      });
      if (res.ok) {
        console.log(`Registered ${p.name}`);
      } else {
        console.error(`Failed to register ${p.name}`);
      }
    } catch (e) {
      console.error(`Error registering ${p.name}:`, e.message);
    }
  }
}

seedPatients();

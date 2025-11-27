// Test simple de l'endpoint de création de client WhatsApp

const WHATSAPP_API_KEY = 'whatsapp-bot-key-2024';

async function testClientCreation() {
  console.log('📱 Test création client WhatsApp...\n');
  
  const clientData = {
    phone: '+237690123456',
    firstName: 'Jean',
    lastName: 'Test'
  };
  
  console.log('Données envoyées:', JSON.stringify(clientData, null, 2));
  
  try {
    const response = await fetch('http://localhost:3000/api/whatsapp/clients/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': WHATSAPP_API_KEY
      },
      body: JSON.stringify(clientData)
    });
    
    const result = await response.json();
    
    console.log('\nStatut:', response.status);
    console.log('Résultat:', JSON.stringify(result, null, 2));
    
    if (response.ok) {
      console.log('\n✅ Client créé/trouvé avec succès !');
      return result;
    } else {
      console.log('\n❌ Erreur lors de la création du client');
      return null;
    }
  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    return null;
  }
}

testClientCreation();


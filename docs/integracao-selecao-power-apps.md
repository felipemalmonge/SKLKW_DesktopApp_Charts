# Seleção de registos no Power Apps

O PCF informa a seleção; o Canvas executa os conectores, atualiza as variáveis e navega. Não é necessário dar acesso direto às listas SharePoint ao PCF.

1. Importe a solução e atualize o componente no Studio.
2. No exemplo abaixo, substitua `PCF_Dashboard` pelo nome real do componente. Mantenha `Items` ligado a `Coll_AllDataCollection` e inclua as colunas `CustomID` e `Source` nos campos do componente. A coleção também precisa de conter o campo numérico `ID`.
3. Acrescente a seguinte fórmula ao `OnVisible` do ecrã do dashboard, preservando as ações existentes:

```powerfx
Set(varPCFOpeningRecord, false);
Set(varPCFLastSelectionCount, Coalesce(PCF_Dashboard.recordSelectionCount, 0))
```

4. Na propriedade de entrada `isOpeningRecord` do PCF, defina `varPCFOpeningRecord`. O componente mostra o indicador enquanto esta variável estiver a `true`.
5. Configure o `OnChange` do componente com a fórmula abaixo. Se já existir uma fórmula nesse evento, integre-a sem eliminar as ações existentes. A fórmula usa vírgulas como separadores de argumentos e ponto e vírgula para encadear ações, como no exemplo da aplicação.

```powerfx
If(
    PCF_Dashboard.recordSelectionCount > 0 &&
        PCF_Dashboard.recordSelectionCount <> Coalesce(varPCFLastSelectionCount, 0),
    Set(varPCFLastSelectionCount, PCF_Dashboard.recordSelectionCount);
    Set(varPCFOpeningRecord, true);
    IfError(
        If(
            IsBlank(PCF_Dashboard.selectedRecordId) ||
                IsBlank(PCF_Dashboard.selectedRecordSource),
            Notify("Não foi possível identificar o CustomID e a origem do registo.", NotificationType.Error),
            With(
                {
                    registos: Filter(
                        Coll_AllDataCollection,
                        CustomID = PCF_Dashboard.selectedRecordId &&
                            Source = PCF_Dashboard.selectedRecordSource
                    )
                },
                If(
                    CountRows(registos) <> 1,
                    Notify("O registo selecionado não foi encontrado ou não é único na coleção.", NotificationType.Error),
                    With(
                        { registo: First(registos) },
                        If(
                            !(registo.Source in ["Dispo", "Verladung", "Werkstatt", "Unfallmeldung"]),
                            Notify("A origem do registo selecionado não é suportada.", NotificationType.Error),
                            Set(varG_selectedSourceDashboard, registo.Source);
                            If(
                                    !registo.AlreadyAccessed_x003f_,
                                    Set(varG_refreshDataSource, true);
                                    Switch(
                                        registo.Source,
                                        "Dispo",
                                        Patch(
                                            Dispo_CustomerInfo,
                                            LookUp(Dispo_CustomerInfo, ID = registo.ID),
                                            { 'AlreadyAccessed?': true, FirstAccess: User().FullName }
                                        ),
                                        "Verladung",
                                        Patch(
                                            'Verladung List',
                                            LookUp('Verladung List', ID = registo.ID),
                                            { 'AlreadyAccessed?': true, FirstAccess: User().FullName }
                                        ),
                                        "Werkstatt",
                                        Patch(
                                            'Claims Werkstatt List',
                                            LookUp('Claims Werkstatt List', ID = registo.ID),
                                            { 'AlreadyAccessed?': true, FirstAccess: User().FullName }
                                        ),
                                        "Unfallmeldung",
                                        Patch(
                                            'Claims SharePoint List',
                                            LookUp('Claims SharePoint List', ID = registo.ID),
                                            { 'AlreadyAccessed?': true, FirstAccess: User().FullName }
                                        )
                                    ),
                                    Set(varG_refreshDataSource, false)
                                );
                            ClearCollect(
                                colClaimPhotos,
                                Filter(Claims_Photos, 'Custom ID' = Text(registo.ID))
                            );
                            Set(varG_selectedItemForm, registo);
                            ClearCollect(Coll_SelectedItemForm, registo);
                            Navigate(DetailedFormScreen, ScreenTransition.None)
                        )
                    )
                )
            )
        ),
        Notify("Não foi possível abrir o registo. Verifique os dados e as permissões.", NotificationType.Error)
    );
    Set(varPCFOpeningRecord, false)
)
```

`selectedRecordId` contém o identificador apresentado na tabela, que deve corresponder a `CustomID`. A fórmula encontra o registo completo na coleção usando `CustomID` e `Source`; em seguida usa o `ID` numérico desse registo para as listas SharePoint e fotografias. Assim, o `ID` numérico não precisa de ser exposto ao dataset do PCF. `recordSelectionCount` permite distinguir novos cliques, incluindo na mesma linha, de outras alterações do componente. Se faltar o identificador, se o registo deixar de existir na coleção ou se houver duplicados com a mesma origem e CustomID, a aplicação apresenta um erro em vez de navegar para outro registo.

Os filtros de período, origem, estado e pesquisa são guardados no estado de sessão do PCF. Teste o regresso ao dashboard, a seleção repetida, o indicador durante a abertura e a recuperação após um erro, além das quatro origens e dos registos já acedidos ou não acedidos. A lógica de atualização e navegação só pode ser validada no ambiente Canvas com as respetivas ligações e permissões.

## Atualização após editar

Mantenha `Items` ligado a `Coll_AllDataCollection`. Ao voltar ao dashboard, a aplicação deve reconstruir essa coleção com a rotina existente de atualização das quatro listas e das colunas `Source`, `StatusValue`, `AuthorValue` e `StatusGE`. O PCF recebe novamente o dataset quando a coleção ligada muda.

Se a rotina estiver no `OnSelect` de um botão, esse botão deve estar no mesmo ecrã do dashboard: a função `Select` não funciona entre ecrãs. Preserve o `OnVisible` existente e acrescente, ou adapte o `If` existente para usar o nome do botão nesse ecrã:

```powerfx
If(varG_refreshDataSource, Select(icoAtualizarDashboardPCF))
```

O `Icon2_7` existente atualiza coleções individuais, mas não reconstrói `Coll_AllDataCollection`. Para o dashboard do PCF, crie outro ícone no mesmo ecrã e copie para o seu `OnSelect` a rotina completa do `Icon2_3` do dashboard original, incluindo as verificações de permissões e o `ClearCollect` de `Coll_AllDataCollection`. Substitua a chamada a `Icon2_7` no `OnVisible` pela chamada ao novo ícone; não execute as duas rotinas para o mesmo regresso.

`Select` agenda o `OnSelect` e não espera que termine. Portanto, não limpe `varG_refreshDataSource` imediatamente depois do `Select` assumindo que a atualização terminou. A rotina original fornecida não limpa essa variável no final, pelo que a atualização volta a executar-se em regressos posteriores enquanto ela estiver verdadeira. Preserve as verificações de permissões e o tratamento de erros da aplicação. Os filtros permanecem ativos: um registo alterado pode deixar de aparecer na tabela se já não corresponder ao filtro selecionado.

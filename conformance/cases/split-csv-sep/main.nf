workflow {
    channel.fromPath('data/terrain.csv')
        .splitCsv(sep: ';')
        .view()
}
